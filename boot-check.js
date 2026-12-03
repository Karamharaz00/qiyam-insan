// Runs on every browser, even very old ones (plain ES5). If the app can't start, say so instead of leaving a stuck page.
(function () {
  var message = 'المتصفح ده مش قادر يشغّل التطبيق. افتح اللينك من Google Chrome أو Safari بعد ما تحدّثه من المتجر، وبعدين جرّب تاني.';
  function show(text) {
    var root = document.getElementById('root');
    if (!root || !root.querySelector('.loading')) return;
    root.innerHTML = '<main class="loading"><div class="boot-fail"><img src="logo.webp" alt="قيم إنسان" width="110" height="135"><p></p><a class="btn" href=""></a></div></main>';
    root.querySelector('p').textContent = text;
    var again = root.querySelector('a');
    again.textContent = 'إعادة المحاولة';
    again.href = location.href;
  }
  window.__qiyamBootFail = show;
  var modules = 'noModule' in document.createElement('script');
  if (!modules) { document.addEventListener('DOMContentLoaded', function () { show(message); }); return; }
  window.addEventListener('error', function (event) {
    if (event && event.filename && /\/(app|data|chunk)[^/]*\.js/.test(event.filename)) setTimeout(function () { show(message); }, 300);
  });
  setTimeout(function () { show('التحميل خد وقت أطول من العادي. اتأكد من النت، أو افتح اللينك من Google Chrome أو Safari.'); }, 25000);
})();
