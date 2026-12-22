const $ = id => document.getElementById(id);
const canvas = $('canvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });
let img = null, current = null;

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!img) return;
  const scale = Math.max(canvas.width / img.width, canvas.height / img.height) * $('zoom').value;
  const w = img.width * scale, h = img.height * scale;
  ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const p = data.data;
  for (let i = 0; i < p.length; i += 4) {
    p[i] = p[i + 1] = p[i + 2] = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
  }
  ctx.putImageData(data, 0, 0);
}

$('file').onchange = e => {
  if (!e.target.files[0]) return;
  const next = new Image();
  next.onload = () => { img = next; URL.revokeObjectURL(next.src); draw(); };
  next.onerror = () => alert('ছবিটা খোলা গেল না, JPG বা PNG দিন।');
  next.src = URL.createObjectURL(e.target.files[0]);
};
$('zoom').oninput = draw;
$('open').onclick = () => $('dialog').showModal();
$('close').onclick = () => $('dialog').close();

$('form').onsubmit = async e => {
  e.preventDefault();
  if (!img) return alert('আগে ছবি দিন।');
  const btn = e.submitter;
  btn.disabled = true;
  btn.textContent = 'পাঠানো হচ্ছে...';
  const slow = setTimeout(() => alert('সার্ভার সাড়া দিচ্ছে না। ইন্টারনেট আর config.js চেক করুন।'), 10000);
  try {
    await db.collection('pending').add({
      photo: canvas.toDataURL('image/jpeg', 0.8),
      name: $('inName').value.trim(),
      crime: $('inCrime').value.trim(),
      method: $('method').value,
      last4: $('last4').value,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    alert('জমা হয়েছে! অনুমোদনের পর বোর্ডে উঠবে।');
    e.target.reset();
    img = null;
    draw();
    $('dialog').close();
  } catch (err) {
    console.error(err);
    alert('পাঠানো গেল না: ' + (err.code || '') + ' ' + err.message);
  } finally {
    clearTimeout(slow);
    btn.disabled = false;
    btn.textContent = 'অনুমোদনের জন্য পাঠান';
  }
};

db.doc('board/current').onSnapshot(d => {
  current = d.exists ? d.data({ serverTimestamps: 'estimate' }) : null;
  $('empty').hidden = !!current;
  $('wanted').hidden = !current;
  if (!current) return;
  $('photo').src = current.photo;
  $('name').textContent = current.name;
  $('crime').textContent = current.crime;
  tick();
}, err => alert('বোর্ড লোড হয়নি: ' + err.code));

function tick() {
  if (!current) return;
  const s = Math.floor((Date.now() - current.approvedAt.toMillis()) / 1000);
  $('timer').textContent = [s / 3600, s / 60 % 60, s % 60]
    .map(n => String(Math.max(0, Math.floor(n))).padStart(2, '0')).join(':');
}
setInterval(tick, 1000);
$('date').textContent = new Date().toLocaleDateString('bn-BD', { dateStyle: 'full' });