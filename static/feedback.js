// ご意見箱。<form id="feedback" data-api="…" data-site="kokkai"> を minna_api の POST /v1/feedback に送る。
// 送った内容は公開しない（ダッシュボードだけで読む）。新刊ウォッチの static/feedback.js と同じ中身。
// ?from=/m/<issueID>/ で開かれたら「どのページについての意見か」を添える（外すこともできる）。
(function () {
  var form = document.getElementById('feedback');
  if (!form || !form.dataset.api) return;
  var API = form.dataset.api.replace(/\/$/, ''), SITE = form.dataset.site;
  var ROOT = (form.dataset.root || '/').replace(/\/?$/, '/');  // サイトの根（パスはここからの相対で持つ）
  var MAX = 1000, DRAFT = 'feedback-draft-' + SITE;
  var text = form.querySelector('textarea'), count = form.querySelector('.fb-count');
  var msg = form.querySelector('.fb-msg'), button = form.querySelector('button[type=submit]');

  form.hidden = false;
  var off = document.querySelector('.fb-off');
  if (off) off.hidden = true;

  // どのページから来たか。サイト内のパスだけ受け付ける
  var from = '';
  try { from = new URLSearchParams(location.search).get('from') || ''; } catch (e) { /* 古いブラウザ */ }
  if (!/^\/[\w\-./%~]*$/.test(from) || from === '/feedback/') from = '';
  var pageBox = form.querySelector('.fb-page');
  if (from && pageBox) {
    var link = pageBox.querySelector('a');
    link.href = ROOT + from.slice(1);
    link.textContent = decodeURI(from);
    pageBox.hidden = false;
  }

  // 書きかけは端末の中に残す（送ったら消す）
  try { text.value = localStorage.getItem(DRAFT) || ''; } catch (e) { /* プライベートモードなど */ }
  function update() {
    var n = text.value.trim().length;
    count.textContent = n + ' / ' + MAX;
    count.classList.toggle('over', n > MAX);
    try { localStorage.setItem(DRAFT, text.value); } catch (e) { /* 覚えなくても動く */ }
  }
  text.addEventListener('input', update);
  update();

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var body = text.value.trim();
    var topic = (form.querySelector('input[name=topic]:checked') || {}).value;
    if (body.length < 5) { msg.textContent = '5 文字以上で書いてください。'; text.focus(); return; }
    if (body.length > MAX) { msg.textContent = MAX + ' 文字までです。'; text.focus(); return; }
    var withPage = from && form.querySelector('input[name=with_page]').checked;
    button.disabled = true;
    msg.textContent = '送っています…';
    fetch(API + '/v1/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'minna' },
      body: JSON.stringify({
        site: SITE, topic: topic, body: body, page: withPage ? from : '',
        width: window.innerWidth, website: form.querySelector('input[name=website]').value,
      }),
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) {
        if (!r.ok) throw new Error(data.error || '送れませんでした');
      });
    }).then(function () {
      try { localStorage.removeItem(DRAFT); } catch (e) { /* なにもしない */ }
      var back = from ? '<a href="' + ROOT + from.slice(1) + '">見ていたページに戻る</a> ・ ' : '';
      form.outerHTML = '<div class="fb-done" role="status"><p><strong>ありがとうございます。届きました。</strong></p>' +
        '<p>いただいたご意見はすべて読んで、サイトづくりの参考にします。</p>' +
        '<p>' + back + '<a href="./">もう 1 件送る</a></p></div>';
      // フォームが縮むので、お礼が画面の外に出ないようにする
      var done = document.querySelector('.fb-done');
      if (done) done.scrollIntoView({ block: 'center' });
    }).catch(function (err) {
      button.disabled = false;
      msg.textContent = err.message === 'Failed to fetch'
        ? '通信できませんでした。時間をおいてもう一度お試しください（書いた内容は残っています）。'
        : err.message + '（書いた内容は残っています）';
    });
  });
})();
