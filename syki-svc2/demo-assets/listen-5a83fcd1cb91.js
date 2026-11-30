(() => {
  "use strict";
  const slots = JSON.parse(document.getElementById("slots").textContent);
  const audio = document.getElementById("audio");
  const dock = document.getElementById("dock");
  const all = Array.from(document.querySelectorAll("[data-slot]"));
  const bySlot = new Map(all.map(button => [Number(button.dataset.slot), button]));
  let active = null;
  let loading = null;
  let wantPlay = false;
  let generation = 0;
  let displayedAsset = null;

  function assetURL(key) {
    return new URL("audio/" + key + ".mp3", document.baseURI).href;
  }
  function pressed(playing) {
    if (active !== null) bySlot.get(active).setAttribute("aria-pressed", String(playing));
  }
  function position() {
    return loading ? loading.at : (Number.isFinite(audio.currentTime) ? audio.currentTime : 0);
  }
  function seek(at) {
    if (Number.isFinite(audio.duration)) audio.currentTime = Math.max(0, Math.min(at, Math.max(0, audio.duration - 0.07)));
  }
  function play() {
    const requested = generation;
    wantPlay = true;
    const attempt = audio.play();
    if (attempt) attempt.catch(err => {
      if (requested !== generation || err.name === "AbortError") return;
      wantPlay = false;
      pressed(false);
      if (err.name !== "NotAllowedError") document.getElementById("now-context").textContent = "Playback unavailable for this clip.";
    });
  }
  function route(button, at, shouldPlay) {
    const next = Number(button.dataset.slot);
    const info = slots[next];
    ++generation;
    pressed(false);
    active = next;
    wantPlay = shouldPlay;
    document.getElementById("now-label").textContent = info.label;
    document.getElementById("now-context").textContent = info.context;
    dock.hidden = false;
    if (displayedAsset === info.asset && audio.readyState >= 1) {
      loading = null;
      seek(at);
      if (shouldPlay) play();
      else audio.pause();
      pressed(shouldPlay && !audio.paused);
      return;
    }
    audio.pause();
    displayedAsset = info.asset;
    const url = assetURL(info.asset);
    loading = {at, url, generation};
    audio.src = url;
    audio.load();
    if (shouldPlay) play();
  }
  audio.addEventListener("loadedmetadata", () => {
    if (!loading || loading.generation !== generation || audio.currentSrc !== loading.url) return;
    const target = loading.at;
    loading = null;
    seek(target);
    if (wantPlay && audio.paused) play();
    if (!wantPlay && !audio.paused) audio.pause();
  });
  audio.addEventListener("playing", () => { if (!audio.paused && active !== null) { wantPlay = true; pressed(true); } });
  audio.addEventListener("pause", () => { if (!loading && audio.paused) { wantPlay = false; pressed(false); } });
  audio.addEventListener("ended", () => { wantPlay = false; pressed(false); });
  audio.addEventListener("error", () => {
    if (!audio.getAttribute("src") || active === null) return;
    loading = null; wantPlay = false; pressed(false);
    document.getElementById("now-context").textContent = "This clip could not be decoded.";
  });
  document.addEventListener("click", event => {
    const button = event.target.closest("button[data-slot]");
    if (!button) return;
    const next = Number(button.dataset.slot);
    if (next === active) {
      if (!audio.paused || (loading && wantPlay)) { wantPlay = false; audio.pause(); pressed(false); }
      else { if (audio.ended) seek(0); play(); }
      return;
    }
    const at = active !== null && slots[active].group === slots[next].group && !audio.ended ? position() : 0;
    route(button, at, true);
  });
  for (const menu of document.querySelectorAll("select[data-variant-menu]")) {
    menu.addEventListener("change", () => {
      const scope = menu.closest("[data-switcher]");
      const currentButton = active === null ? null : bySlot.get(active);
      let panel;
      for (const variant of scope.querySelectorAll("[data-variant]")) {
        variant.hidden = variant.dataset.variant !== menu.value;
        if (!variant.hidden) panel = variant;
      }
      if (!panel || !currentButton || !scope.contains(currentButton)) return;
      const role = currentButton.dataset.role;
      const button = Array.from(panel.querySelectorAll("[data-role]")).find(b => b.dataset.role === role);
      if (!button) return;
      const playing = loading ? wantPlay : !audio.paused && !audio.ended;
      route(button, position(), playing);
    });
  }
  document.getElementById("dismiss-player").addEventListener("click", () => {
    const owner = active === null ? null : bySlot.get(active);
    ++generation; wantPlay = false; pressed(false); active = null; loading = null; displayedAsset = null;
    audio.pause(); audio.removeAttribute("src"); audio.load(); dock.hidden = true;
    if (owner && owner.getClientRects().length) owner.focus({preventScroll:true});
  });
  const dialog = document.getElementById("figure-dialog");
  document.getElementById("zoom-figure").addEventListener("click", () => {
    dialog.querySelector("img").src = document.getElementById("architecture").src;
    dialog.showModal();
  });
  document.getElementById("close-figure").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
  for (const link of document.querySelectorAll("nav a")) {
    link.addEventListener("click", () => { for (const a of document.querySelectorAll("nav a")) a.removeAttribute("aria-current"); link.setAttribute("aria-current","true"); });
  }
})();
