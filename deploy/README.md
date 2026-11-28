# Deployment template

This is a deployment template, not a live-host configuration. Replace the example domain/certificate paths in `server/nginx-nyaayos.conf`, provision DNS and TLS, then set `APP_ORIGIN` to the HTTPS origin in `/etc/nyaayos/nyaayos.env`. Keep the HSTS line commented until the owner confirms valid TLS.

Create a dedicated `nyaayos` OS user. The service expects the built static site under `/var/www/nyaayos/html`, and private SQLite/upload files under `/var/lib/nyaayos/data` and `/var/lib/nyaayos/storage`. Install the service files into systemd, inspect them, and run `nginx -t` before enabling either service. Do not put secrets in the repository or the frontend environment.

The nightly timer invokes `scripts/backup-db.sh`. Install `sqlite3`, `age`, and `rclone`; set `DATA_DIR`, `BACKUP_DIR`, `BACKUP_AGE_RECIPIENT`, and `BACKUP_REMOTE` through `/etc/nyaayos/backup.env`. Use a remote destination with its own access controls and retention. The restore script decrypts to a separate `.restore` file after integrity validation; stop the API and follow the operator's reviewed replacement procedure. Test backup and restore with a non-production database before enabling the timer.

Neither the Nginx file nor systemd units have been installed or validated on a target server. No preview deployment is configured because the host/domain has not been selected.
