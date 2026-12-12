// The phone's back button moves back inside the app instead of closing it:
// open form → closes the form; print preview → closes it; a family or event page → back to its list;
// any other section → the home dashboard; only from the dashboard does back leave the app.
const GUARD = { qiyamGuard: true };
let leaving = false;
let armed = false;

function arm() {
  if (!history.state?.qiyamGuard) history.pushState(GUARD, '', location.href);
  armed = true;
}

function stepBack() {
  const dialog = document.querySelector('dialog[open]');
  if (dialog) { dialog.close(); return true; }
  const print = document.querySelector('.print-layer [data-action=print-close]');
  if (print) { print.click(); return true; }
  const back = document.querySelector('main [data-action$="-back"], #app [data-action$="-back"], [data-action=family-back], [data-action=campaign-back]');
  if (back) { back.click(); return true; }
  const nav = document.querySelector('nav [data-action=nav]');
  if (!nav) return false; // sign-in screens: let the phone leave
  const current = document.querySelector('nav [data-action=nav][aria-current=page]')?.dataset.key;
  const home = document.querySelector('nav [data-action=nav][data-key=home]');
  if (home && current !== 'home') { home.click(); window.scrollTo(0, 0); return true; }
  return false;
}

addEventListener('popstate', event => {
  // Ignore startup, forward navigation and hash changes that did not consume our guard.
  if (leaving || !armed || event.state?.qiyamGuard) return;
  armed = false;
  if (stepBack()) { arm(); return; }
  // On the dashboard: the guard entry is already gone, so one more step back leaves the app.
  leaving = true;
  history.back();
});

// Arm once the app is on screen, and again after every navigation that replaced the history entry.
const start = () => { if (!leaving) arm(); };
addEventListener('pageshow',event=>{if(event.persisted){leaving=false;start()}});
if (document.readyState === 'complete') start(); else addEventListener('load', start);
document.addEventListener('click', () => { if (!leaving && !history.state?.qiyamGuard) arm(); }, true);

// Refresh the installed files in the background. Leave the current screen and any open form in place.
if ('serviceWorker' in navigator) {
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) navigator.serviceWorker.getRegistration().then(registration => registration?.update()).catch(() => {});
  });
}
