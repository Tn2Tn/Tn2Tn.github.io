(() => {
  const SUPABASE_URL = "https://lnjeyqwteautkvwrkgbe.supabase.co";
  const SUPABASE_KEY = "sb_publishable_T0lmc-JHGB-h9MXAVFEukQ_-oJ3NEpE";

  function start() {
    if (!window.supabase?.createClient) return;

    const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    const makeId = () => crypto.randomUUID
      ? crypto.randomUUID()
      : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
          const r = Math.random() * 16 | 0;
          return (c === "x" ? r : (r & 3 | 8)).toString(16);
        });
    const visitorKey = "tn2tn_visitor_id";
    const sessionKey = "tn2tn_visitor_session";
    let visitorId = localStorage.getItem(visitorKey);
    // Preserve identity for browsers already tracked by the old session-based tracker.
    if (!visitorId) visitorId = localStorage.getItem(sessionKey) || makeId();
    localStorage.setItem(visitorKey, visitorId);

    let sessionId = sessionStorage.getItem(sessionKey);
    if (!sessionId) {
      sessionId = makeId();
      sessionStorage.setItem(sessionKey, sessionId);
    }

    const sendVisit = eventType => {
      fetch(`${SUPABASE_URL}/functions/v1/record-visitor`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": SUPABASE_KEY
        },
        body: JSON.stringify({
          visitor_id: visitorId,
          session_id: sessionId,
          page_path: window.location.pathname,
          event_type: eventType
        })
      }).then(async response => {
        if (!response.ok) {
          const detail = await response.text();
          throw new Error(detail || `HTTP ${response.status}`);
        }
      }).catch(error => console.warn("Visitor tracking failed:", error));
    };

    // Record the page load once, then refresh online status every minute.
    sendVisit("page_view");
    window.setInterval(() => sendVisit("heartbeat"), 60_000);

    async function applySiteSettings() {
      const [{ data: sections, error: sectionsError }, { data: siteRows, error: siteError }] =
        await Promise.all([
          db.from("section_settings").select("section_key, enabled"),
          db.from("site_settings").select("maintenance_mode, maintenance_message").limit(1)
        ]);

      if (sectionsError) console.warn("Could not load section settings:", sectionsError.message);
      if (!sectionsError && sections) {
        const settings = Object.fromEntries(sections.map(row => [row.section_key, row.enabled]));
        const pageControls = [
          {key:"page_homepage",path:"/",label:"Homepage"},
          {key:"page_podcast",path:"/podcast/",label:"Podcast"},
          {key:"page_original_podcast",path:"/Original-Podcast/",label:"Original Podcast"},
          {key:"page_ll",path:"/LL/",label:"LL"},
          {key:"page_videos",path:"/videos/",label:"Videos"},
          {key:"page_90_seconds",path:"/90_Seconds/",label:"90 Seconds"}
        ];
        const cleanPath = path => path.length > 1 && path.endsWith("/") ? path.slice(0,-1) : path;
        // Explicit page panels use their own switch key. Direct page URLs remain accessible.
        const setPanelVisibility = (panel, key) => {
          if (!panel || !key || !Object.prototype.hasOwnProperty.call(settings, key)) return;
          if (!panel.hasAttribute("data-page-control-original-hidden")) {
            panel.setAttribute("data-page-control-original-hidden", panel.hidden ? "1" : "0");
          }
          const shouldHide = settings[key] === false ||
            panel.getAttribute("data-page-control-original-hidden") === "1";
          panel.hidden = shouldHide;
          if (shouldHide) panel.setAttribute("aria-hidden", "true");
          else panel.removeAttribute("aria-hidden");
        };
        const applyPageVisibility = () => {
          document.querySelectorAll("[data-page-panel][data-page-key]").forEach(panel => {
            setPanelVisibility(panel, panel.getAttribute("data-page-key"));
          });
          document.querySelectorAll("a[href]").forEach(link => {
            if (link.closest("[data-page-panel][data-page-key]")) return;
            let target;
            try { target = new URL(link.href, window.location.origin); }
            catch (_) { return; }
            if (target.origin !== window.location.origin) return;
            const page = pageControls.find(item => cleanPath(item.path) === cleanPath(target.pathname));
            if (!page) return;
            const panel = link.closest(".video-item, .pag, .page-panel, [data-page-panel]") || link;
            setPanelVisibility(panel, page.key);
          });
        };

        applyPageVisibility();
        if (document.body && !window.__tnPageControlObserver) {
          window.__tnPageControlObserver = new MutationObserver(() => applyPageVisibility());
          window.__tnPageControlObserver.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["href"]
          });
        }

        // Apply both ON and OFF states on every page that includes this tracker.
        const quotesEnabled = settings.quote_overlay !== false;
        const quoteButtons = [...document.querySelectorAll("button")]
          .filter(button => button.textContent.trim().toLowerCase().includes("show today's quote"));
        quoteButtons.forEach(button => { button.hidden = !quotesEnabled; });
        const quoteOverlay = document.getElementById("quoteOverlay");
        if (quoteOverlay) quoteOverlay.hidden = !quotesEnabled;

        const galleryEnabled = settings.podcast_gallery !== false;
        document.querySelectorAll(".gallery-container, #galleryContainer")
          .forEach(gallery => { gallery.hidden = !galleryEnabled; });
      }

      if (siteError) {
        console.warn("Could not load site status:", siteError.message);
        return;
      }

      const site = siteRows?.[0];
      if (site?.maintenance_mode) {
        const cover = document.createElement("div");
        cover.id = "site-maintenance-cover";
        cover.setAttribute("role", "alert");
        const style = document.createElement("style");
        style.textContent = `
          #site-maintenance-cover { position:fixed; inset:0; z-index:99999; display:grid; place-items:center; padding:24px; background:#222; color:#fff; font-family:Arial,sans-serif; text-align:center; }
          #site-maintenance-cover .maintenance-card { width:min(560px,100%); padding:36px; border:1px solid #46515c; border-radius:16px; background:#31343c; }
          #site-maintenance-cover h1 { margin:0 0 14px; color:#9fc5e8; }
          #site-maintenance-cover p { margin:0; line-height:1.6; color:#d5dbe0; }
        `;
        document.head.appendChild(style);
        cover.innerHTML = `
          <div class="maintenance-card">
            <h1>We'll be right back</h1>
            <p></p>
          </div>`;
        cover.querySelector("p").textContent =
          site.maintenance_message || "The website is temporarily unavailable while we carry out maintenance.";
        document.body.appendChild(cover);
      }
    }

    applySiteSettings().catch(error => console.warn("Could not apply site settings:", error));
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
