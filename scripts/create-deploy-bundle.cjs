const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

function readOption(name, fallback) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : fallback;
}

function fail(message) {
  process.stderr.write(`${message}\n`);
  process.exitCode = 1;
}

const root = path.resolve(readOption('--root', path.join(__dirname, '..')));
const outputPath = path.resolve(readOption('--out', path.join(os.tmpdir(), `nyaayos-deploy-bundle-${process.pid}`)));
const rootRelativeOutput = path.relative(root, outputPath);
const outputIsInsideRoot = rootRelativeOutput === '' || (rootRelativeOutput !== '..' && !rootRelativeOutput.startsWith(`..${path.sep}`) && !path.isAbsolute(rootRelativeOutput));

if (outputIsInsideRoot) {
  fail('Bundle output must be outside the source tree.');
  process.exit(1);
}
if (fs.existsSync(outputPath)) {
  fail('Bundle output path already exists; choose a new path.');
  process.exit(1);
}

const fileCount = { value: 0 };
let outputCreated = false;

function copyFile(sourceRelative, bundleRelative) {
  const source = path.join(root, sourceRelative);
  const stats = fs.lstatSync(source);
  if (!stats.isFile() || stats.isSymbolicLink()) throw new Error(`Deployment input is not a regular file: ${sourceRelative}`);
  const destination = path.join(outputPath, bundleRelative);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(source, destination, fs.constants.COPYFILE_EXCL);
  fileCount.value += 1;
}

function copyTree(sourceRelative, bundleRelative) {
  const source = path.join(root, sourceRelative);
  const stats = fs.lstatSync(source);
  if (stats.isSymbolicLink()) throw new Error(`Deployment input contains a symbolic link: ${sourceRelative}`);
  if (stats.isFile()) {
    copyFile(sourceRelative, bundleRelative);
    return;
  }
  if (!stats.isDirectory()) throw new Error(`Unsupported deployment input: ${sourceRelative}`);
  for (const entry of fs.readdirSync(source, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const input = path.posix.join(sourceRelative.replaceAll(path.sep, '/'), entry.name);
    const output = path.posix.join(bundleRelative, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`Deployment input contains a symbolic link: ${input}`);
    if (entry.isDirectory()) copyTree(input, output);
    else if (entry.isFile()) copyFile(input, output);
    else throw new Error(`Unsupported deployment input: ${input}`);
  }
}

try {
  const required = [
    'dist/index.html',
    'package.json',
    'package-lock.json',
    'server/server.js',
    'server/db.js',
    'server/auth.js',
    'server/package.json',
    'deploy/nyaayos-api.service',
    'deploy/nyaayos-backup.service',
    'deploy/nyaayos-backup.timer',
    'server/nginx-nyaayos.conf',
    'deploy/README.md'
  ];
  for (const file of required) {
    if (!fs.existsSync(path.join(root, file))) throw new Error(`Required deployment input is missing: ${file}`);
  }

  fs.mkdirSync(outputPath, { recursive: false });
  outputCreated = true;
  copyTree('dist', 'dist');
  for (const file of ['package.json', 'package-lock.json']) copyFile(file, file);
  for (const file of ['server/server.js', 'server/db.js', 'server/auth.js', 'server/package.json']) copyFile(file, file);
  for (const file of ['deploy/nyaayos-api.service', 'deploy/nyaayos-backup.service', 'deploy/nyaayos-backup.timer', 'deploy/README.md']) copyFile(file, file);
  copyFile('server/nginx-nyaayos.conf', 'deploy/nginx-nyaayos.conf');
  process.stdout.write(`Deployment bundle created with ${fileCount.value} allowlisted files.\n`);
} catch (error) {
  if (outputCreated) fs.rmSync(outputPath, { recursive: true, force: true });
  fail(`Deployment bundle creation failed: ${error.message}`);
}
