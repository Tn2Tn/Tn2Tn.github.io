(() => {
  if (window.__tn2tnAdminAccessInstalled) return;
  window.__tn2tnAdminAccessInstalled = true;

  const SUPABASE_URL = "https://lnjeyqwteautkvwrkgbe.supabase.co";
  const SUPABASE_KEY = "sb_publishable_T0lmc-JHGB-h9MXAVFEukQ_-oJ3NEpE";
  const pageAlreadyHasOwnerModal = Boolean(document.getElementById("ownerLoginOverlay"));

  function ensureModal() {
    let overlay = document.getElementById("ownerLoginOverlay");
    if (overlay) return overlay;

    const style = document.createElement("style");
    style.textContent = `
#ownerLoginOverlay{display:none;position:fixed;inset:0;z-index:100001;background:rgba(0,0,0,.78);align-items:center;justify-content:center;padding:20px;font-family:Arial,sans-serif}
      #ownerLoginBox{width:min(410px,100%);padding:30px;border:1px solid #653044;border-radius:12px;background:#171317;color:#f5edf0;text-align:center;box-shadow:inset 0 1px 0 rgba(255,255,255,.035),inset 0 0 24px rgba(110,25,52,.12),0 12px 36px rgba(0,0,0,.42)}
      #ownerLoginBox h2{margin:0 0 12px;color:#e5a0b1;font-size:23px;font-weight:600;letter-spacing:.01em}
      #ownerLoginBox p{color:#c9bdc2;line-height:1.55}
      #ownerLoginBox button{margin:10px 5px 0;padding:11px 17px;border:1px solid #653044;border-radius:7px;cursor:pointer;font-size:14px;font-weight:600;transition:background .15s ease,border-color .15s ease}
      #ownerLoginBox button:focus-visible{outline:2px solid #d9563b;outline-offset:3px}
      #ownerGoogleSignIn{background:#5b1c32;color:#fff;border-color:#87334d}
      #ownerGoogleSignIn:hover{background:#70243e;border-color:#a1435e}
      #ownerLoginClose{background:#242025;color:#e8dce1;border-color:#484047}
      #ownerLoginClose:hover{background:#302a31;border-color:#65545e}
      #ownerLoginStatus{min-height:20px;font-size:13px;color:#e5a0b1}
    `;
    document.head.appendChild(style);

    overlay = document.createElement("div");
    overlay.id = "ownerLoginOverlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.innerHTML = '<div id="ownerLoginBox"><h2>Owner sign-in</h2><p>Sign in with the authorised Google account to continue.</p><p id="ownerLoginStatus" aria-live="polite"></p><button id="ownerGoogleSignIn" type="button">Continue with Google</button><button id="ownerLoginClose" type="button">Cancel</button></div>';
    document.body.appendChild(overlay);
    return overlay;
  }

  let typed = "";
  let lastKeyTime = 0;

  // Capture the shortcut before page-level keyboard handlers can interfere.
  window.addEventListener("keydown", event => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;

    const target = event.target;
    if (target && (
      target.isContentEditable ||
      /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName || "")
    )) return;

    if (event.key === "Escape") {
      const overlay = document.getElementById("ownerLoginOverlay");
      if (overlay) overlay.style.display = "none";
      typed = "";
      return;
    }

    if (!event.key || event.key.length !== 1) return;

    const now = Date.now();
    if (now - lastKeyTime > 2000) typed = "";
    lastKeyTime = now;
    typed = (typed + event.key.toLowerCase()).slice(-5);

    if (typed === "admin") {
      const overlay = ensureModal();
      overlay.style.display = "flex";
      const status = document.getElementById("ownerLoginStatus");
      if (status) status.textContent = "";
      typed = "";
    }
  }, true);

  // The homepage has its own sign-in handler; do not attach a duplicate there.
  if (!pageAlreadyHasOwnerModal) {
    document.addEventListener("click", async event => {
      const clicked = event.target && event.target.closest
        ? event.target.closest("#ownerLoginClose, #ownerGoogleSignIn, #ownerLoginOverlay")
        : null;
      if (!clicked) return;

      if (clicked.id === "ownerLoginClose" || clicked.id === "ownerLoginOverlay") {
        const overlay = document.getElementById("ownerLoginOverlay");
        if (overlay) overlay.style.display = "none";
        return;
      }

      const button = clicked;
      const status = document.getElementById("ownerLoginStatus");
      button.disabled = true;
      if (status) status.textContent = "Opening Google sign-in…";

      try {
        if (!window.supabase || typeof window.supabase.createClient !== "function") {
          await new Promise((resolve, reject) => {
            const script = document.createElement("script");
            script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
            script.onload = resolve;
            script.onerror = () => reject(new Error("Could not load the sign-in service."));
            document.head.appendChild(script);
          });
        }

        if (!window.supabase || typeof window.supabase.createClient !== "function") {
          throw new Error("The sign-in service did not load. Please refresh and try again.");
        }

        const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
        const { error } = await client.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo: window.location.origin + "/admin.html" }
        });
        if (error) throw error;
      } catch (error) {
        if (status) status.textContent = error.message || "Sign-in could not start. Please try again.";
        button.disabled = false;
      }
    });
  }
})();
