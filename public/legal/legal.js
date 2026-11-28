import { legalContent } from './legal-content.js';

const pageNames = Object.keys(legalContent.en.pages);
const params = new URLSearchParams(window.location.search);
let activePage = pageNames.includes(params.get('page')) ? params.get('page') : 'privacy';
let language = 'en';
const nav = document.querySelector('#legal-nav');
const title = document.querySelector('#page-title');
const content = document.querySelector('#content');
const review = document.querySelector('#review-note');
const footer = document.querySelector('#legal-footer');
const selector = document.querySelector('#language');

function render() {
  const locale = legalContent[language];
  title.textContent = locale.pages[activePage].title;
  review.textContent = locale.review;
  footer.textContent = locale.footer;
  nav.replaceChildren(...pageNames.map(page => {
    const link = document.createElement('a');
    link.href = `?page=${encodeURIComponent(page)}`;
    link.textContent = locale.nav[page];
    if (page === activePage) link.setAttribute('aria-current', 'page');
    return link;
  }));
  content.replaceChildren(...locale.pages[activePage].sections.flatMap(([heading, body]) => {
    const sectionTitle = document.createElement('h2');
    sectionTitle.textContent = heading;
    const paragraph = document.createElement('p');
    paragraph.textContent = body;
    return [sectionTitle, paragraph];
  }));
  document.documentElement.lang = language;
  document.title = `${title.textContent} · NyaayOS`;
}

selector.addEventListener('change', event => { language = event.target.value; render(); });
nav.addEventListener('click', event => {
  const link = event.target.closest('a[href]');
  if (!link) return;
  event.preventDefault();
  const requested = new URL(link.href).searchParams.get('page');
  if (pageNames.includes(requested)) activePage = requested;
  history.replaceState(null, '', `?page=${encodeURIComponent(activePage)}`);
  render();
});
render();
