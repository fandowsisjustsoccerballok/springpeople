// Fills the page from RELEASES and runs the "slide to download" slider.
(function () {
  var cur = RELEASES[0];
  document.getElementById("cur-version").textContent = "Version " + cur.version;
  document.getElementById("cur-info").textContent = cur.date + " · " + cur.size + " · " + cur.android;
  document.getElementById("new-in").textContent = "in " + cur.version;
  document.getElementById("direct").href = cur.file;
  var ul = document.getElementById("whats-new");
  cur.notes.forEach(function (n) { var li = document.createElement("li"); li.textContent = n; ul.appendChild(li); });

  var older = document.getElementById("older");
  var rest = RELEASES.slice(1);
  if (!rest.length) older.innerHTML = '<div class="empty">Older versions will show up here.</div>';
  rest.forEach(function (r) {
    var a = document.createElement("a");
    a.className = "row"; a.href = r.file;
    a.innerHTML = '<span class="chev"></span><span class="v"><b></b><small></small></span><span class="size"></span>';
    a.querySelector("b").textContent = "Version " + r.version;
    a.querySelector("small").textContent = r.date;
    a.querySelector(".size").textContent = r.size;
    older.appendChild(a);
  });

  // Spring's slider (lock/lockbar.js) reads where to go when it mounts
  var bar = document.getElementById("lockbar");
  bar.dataset.href = cur.file;
  bar.dataset.download = cur.file.split("/").pop();
})();
