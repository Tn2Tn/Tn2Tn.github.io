const podcastData = [
    /** empty data entry
    {
      posterUrl: "",
      title: "",
      guest: "",
      episode: "",
      summary: "",
      podcastPath: "",
      live:false,
    },
    
    */
   {
  posterUrl: "assets/images/episode11.png",
  title: "Not A Hashkofo Podcast",
  guest: "Shmelke Peters And Marcel Joseph Pearl",
  date: "October 12th 2026",
  summary: "Everything about the TLM, dolphins ,Ramizz and much more with our highly trained hashkofo pannelists",
  podcastPath: "assets/audio/Not Hashkofo Podcast.mp3", 
  "images": "../podcast/assets/images/podcast 11/",
  "imagesNum": 1
       
},
    {
  posterUrl: "assets/images/episode13.png",
  title: "Musical??",
  guest: "Danny Wasyng And Avrumi Eckstein",
  date: "October 22nd 2026",
  summary: "Politics, music and a bunch more shtusim, Honestly not sure what went on in this podcast ;)",
  podcastPath: "assets/audio/Musical.mp3", 
  "images": "../podcast/assets/images/Podcast 13/",
  "imagesNum": 1
},

  ];
  
  // Keep the playlist in newest-to-oldest date order.
  const parsePodcastDate = (date) => Date.parse(date.replace(/\b(\d+)(st|nd|rd|th)\b/gi, "$1"));
  podcastData.sort((a, b) => parsePodcastDate(b.date) - parsePodcastDate(a.date));

  // Global variables for tracking current podcast
  let currentMusic = 0;
  let lastPlayedMusic = 0;
  let audioSource;
  
  //playlist porgress
  function updatePlaylistProgress(index, percentagePlayed) {
  const playlistItems = document.querySelectorAll('[data-playlist-item]');
  
  if (index >= 0 && index < playlistItems.length) {
    const item = playlistItems[index];
    const completeBar = item.querySelector('.complete');
    
    if (completeBar) {
      // Adjust width between 50% (0% played) and 150% (100% played)
      // Clamp the percentage between 0 and 100
      const clampedPercentage = Math.min(Math.max(percentagePlayed, 0), 100);
      completeBar.style.width = `${50 + (clampedPercentage)}%`;
    }
  }
}
  
// Function to update playlist progress based on stored cookies
function updatePlaylistProgressFromCookies() {
  const playlistItems = document.querySelectorAll('[data-playlist-item]');
  
  playlistItems.forEach((item, index) => {
    const podcast = podcastData[index];
    const cookieName = `podcast_progress_${encodeURIComponent(podcast.date.replace(/\s+/g, '_'))}`;
    
    // Find the cookie
    const cookies = document.cookie.split('; ');
    const progressCookie = cookies.find(row => row.startsWith(`${cookieName}=`));
    
    const completeBar = item.querySelector('.complete');
    
    if (progressCookie && completeBar) {
      try {
        const progressData = JSON.parse(progressCookie.split('=')[1]);
        
        // Ensure the podcast path matches to prevent loading progress for a different podcast
        if (progressData.podcastPath === podcast.podcastPath) {
          // Clamp the percentage between 0 and 100
          const clampedPercentage = Math.min(Math.max(progressData.percentagePlayed, 0), 100);
          
          // Adjust width between 50% (0% played) and 150% (100% played)
          completeBar.style.width = `${50 + (clampedPercentage)}%`;
        } else {
          // If podcast path doesn't match, reset to 0%
          completeBar.style.width = '50%';
        }
      } catch (error) {
        // If there's an error parsing the cookie, reset to 0%
        completeBar.style.width = '50%';
      }
    } else {
      // No cookie found, reset to 0%
      completeBar.style.width = '50%';
    }
  });
}


// A browser gets a stable anonymous voter ID so it can like each episode once.
function getPodcastVoterId() {
  const key = "tn2tn_podcast_voter_id";
  let id = localStorage.getItem(key);
  if (!id) {
    id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() :
      "voter-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
    localStorage.setItem(key, id);
  }
  return id;
}
function podcastLikeStorageKey(path) { return "tn2tn_liked_" + path; }
function updatePodcastLikeButton(button, path) {
  const liked = localStorage.getItem(podcastLikeStorageKey(path)) === "1";
  button.classList.toggle("is-liked", liked);
  button.setAttribute("aria-pressed", String(liked));
  button.title = liked ? "Unlike this podcast" : "Like this podcast";
}
function updatePodcastLikeCount(podcastPath, count) {
  document.querySelectorAll("[data-like-count]").forEach(el => {
    if (decodeURIComponent(el.dataset.likeCount) === podcastPath) {
      el.textContent = Number(count || 0).toLocaleString();
    }
  });
}
async function loadPodcastLikeCounts() {
  if (!window.supabase?.createClient) return;
  try {
    const client = window.__tn2tnLikesClient || (window.__tn2tnLikesClient = window.supabase.createClient(
      "https://lnjeyqwteautkvwrkgbe.supabase.co",
      "sb_publishable_T0lmc-JHGB-h9MXAVFEukQ_-oJ3NEpE"
    ));
    const { data, error } = await client.from("podcast_likes").select("podcast_path,likes");
    if (error) throw error;
    (data || []).forEach(row => updatePodcastLikeCount(row.podcast_path, row.likes));
    const button = document.querySelector(".player-like-button");
    if (button) updatePodcastLikeButton(button, podcastData[currentMusic].podcastPath);
  } catch (error) {
    console.error("Could not load podcast likes:", error);
  }
}

// Modify the existing createVideoGallery function to ensure the complete bar exists
function createVideoGallery() {
  const gallery = document.getElementById("videoGallery");
  gallery.innerHTML = ''; // Clear existing content

  podcastData.forEach((podcast, index) => {
    const thumbnail = podcast.posterUrl 
      ? podcast.posterUrl 
      : `https://via.placeholder.com/150/000000/FFFFFF?text=${encodeURIComponent(podcast.title)}`;

    const videoItem = document.createElement("div");
    videoItem.className = "video-item";
    videoItem.setAttribute("role", "button");
    videoItem.setAttribute("tabindex", "0");
    videoItem.setAttribute('data-playlist-item', index);

    videoItem.innerHTML = `
      <img class="thumbnail" src="${thumbnail}" alt="${podcast.title}">
      <div class="video-overlay">
        <h3 class="video-title">${podcast.title}</h3>
        <span class="video-org">${podcast.guest}</span>
        <span class="video-date">${podcast.date}</span>
        <div class="play-icon-container">
          <svg class="play-ring-dot" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
            <path d="M34.8942 0.24557C27.4765 1.2172 20.5608 4.18067 14.8112 8.84448C13.224 10.1238 10.1954 13.1196 8.93208 14.658C4.21905 20.4068 1.17421 27.5645 0.218646 35.1432C-0.0728819 37.5237 -0.0728819 42.479 0.218646 44.8595C0.704525 48.7622 1.69248 52.3734 3.26349 56.0332C7.11813 65.0531 14.9408 72.8585 23.9943 76.7451C29.258 79.0122 34.1492 80 39.9959 80C44.7414 80 48.2073 79.4494 52.5802 78.0244C56.2243 76.826 61.488 74.1702 62.3464 73.0853C62.5731 72.7938 62.6703 72.4213 62.6703 71.8707C62.6703 71.1744 62.6055 70.9963 62.1196 70.5104C61.65 70.0408 61.4556 69.9599 60.8078 69.9599C60.1761 69.9599 60.1761 69.9599 59.836 70.0894C54.8153 73.2634 49.4382 75.1419 44.2069 75.7896C41.9071 76.0649 37.2912 76.0001 34.8456 75.6277C21.8079 73.7168 10.827 64.8588 6.22735 52.5677C3.71698 45.8473 3.32827 37.8638 5.15842 30.8842C8.39761 18.4798 18.1152 8.66635 30.5213 5.26565C34.0682 4.29402 36.692 4.00253 40.8867 4.0997C44.6442 4.18067 46.361 4.40738 49.503 5.26565C56.3539 7.11174 62.978 11.3545 67.5453 16.828C71.8858 22.01 74.6553 28.1961 75.6271 34.8517C75.9996 37.297 76.0644 41.9122 75.789 44.2117C75.1412 49.4423 73.2625 54.8187 70.6225 58.9805C70.0881 59.8387 69.9585 60.1788 69.9585 60.8104C69.9585 61.4581 70.0395 61.6524 70.5092 62.1221C70.9788 62.5917 71.1732 62.6726 71.8534 62.6726C72.3231 62.6726 72.7928 62.5593 73.0195 62.4135C74.0075 61.7172 76.7932 56.3409 77.9431 52.8592C79.3846 48.5031 80 44.7137 80 40.0337C80 34.1554 79.012 29.281 76.7446 24.0019C73.3273 16.0183 67.0918 9.21694 59.1558 4.77984C56.2243 3.14426 51.6894 1.47631 48.1263 0.73139C44.6442 0.00266916 38.4897 -0.224047 34.8942 0.24557Z" fill="white" />
            <path d="M66.42 64.8904C65.9179 64.9876 64.9947 65.943 64.8975 66.4774C64.606 67.9349 65.9179 69.2304 67.3269 68.9065C67.9748 68.7769 68.817 67.8701 68.9141 67.1737C69.1409 65.8135 67.8452 64.6313 66.42 64.8904Z" fill="white" />
          </svg>
          <img class="play-button" src="https://img.icons8.com/sf-regular-filled/512/FFFFFF/circled-chevron-right.png" alt="Go">
        </div>
        <div class="readylistened">
          <div class="complete"></div>
          <div>
        </div>
      </div>
    `;
  
      // Play the selected podcast; the like control has its own click handler.
      const selectPodcast = function() {
        lastPlayedMusic = currentMusic;
        currentMusic = index;
        changePlayerInfo();
        updatePlaylistItem();
      };
      videoItem.addEventListener("click", function(event) {
        if (event.target.closest(".podcast-like-button")) return;
        selectPodcast();
      });
      videoItem.addEventListener("keydown", function(event) {
        if ((event.key === "Enter" || event.key === " ") && event.target === videoItem) {
          event.preventDefault();
          selectPodcast();
        }
      });
      gallery.appendChild(videoItem);
    });
    loadPodcastViewCounts();
  }
  
  async function loadPodcastViewCounts() {
    if (!window.supabase?.createClient) return;
    try {
      const client = window.__tn2tnLikesClient || (window.__tn2tnLikesClient = window.supabase.createClient("https://lnjeyqwteautkvwrkgbe.supabase.co", "sb_publishable_T0lmc-JHGB-h9MXAVFEukQ_-oJ3NEpE"));
      const {data,error} = await client.from("podcast_view_counts").select("podcast_path,views");
      if (error) throw error;
      const counts = new Map((data || []).map(row => [row.podcast_path, Number(row.views)]));
      window.__podcastViewCounts = counts;
      updatePlayerViewCount();
    } catch (error) { console.error("Could not load podcast views:", error); }
  }

function updatePlayerViewCount() {
    const title = document.querySelector("[data-title]");
    if (!title) return;
    let count = document.querySelector("[data-player-view-count]");
    if (!count) {
      count = document.createElement("span");
      count.dataset.playerViewCount = "";
      count.style.cssText = "display:inline-flex;align-items:center;gap:4px;white-space:nowrap;font-size:14px;font-weight:normal;line-height:1;color:#c5c5c5;-webkit-text-fill-color:#c5c5c5";
      count.innerHTML = '<i class="fa-regular fa-eye" style="font-size:10px" aria-hidden="true"></i><span></span>';
      count.setAttribute("aria-label", "Episode views");
      title.parentElement.style.display = "flex";
      title.parentElement.style.alignItems = "center";
      title.parentElement.style.gap = "12px";
      document.querySelector(".episode-actions").appendChild(count);
    }
    const views = window.__podcastViewCounts?.get(podcastData[currentMusic]?.podcastPath);
    count.lastElementChild.textContent = views === undefined ? "" : views.toLocaleString();
    count.style.display = views === undefined ? "none" : "inline-flex";
  }

  // Function to update playlist item
  function updatePlaylistItem() {
    const playlistItems = document.querySelectorAll('[data-playlist-item]');
    playlistItems.forEach((item, index) => {
      if (index === lastPlayedMusic) {
        item.classList.remove('playing');
      }
      if (index === currentMusic) {
        item.classList.add('playing');
      }
    });
  }
  
// Create the player like control independently of episode selection, so its count
// is visible as soon as the podcast page loads.
function ensurePlayerLikeButton() {
  const playerTitle = document.querySelector('[data-title]');
    let playerLikeButton = document.querySelector(".episode-actions .player-like-button");

    // Create the like button once, then reuse it as the selected episode changes.
    if (!playerLikeButton) {
      playerLikeButton = document.createElement("button");
      playerLikeButton.type = "button";
      playerLikeButton.className = "btn-icon podcast-like-button player-like-button";
      playerLikeButton.setAttribute("aria-label", "Like this podcast");
      playerLikeButton.innerHTML = '<span class="podcast-heart" aria-hidden="true">♥</span><span class="podcast-like-count" data-like-count="">0</span>';
      document.querySelector(".episode-actions").appendChild(playerLikeButton);

      playerLikeButton.addEventListener("click", async function(event) {
        event.preventDefault();
        const podcast = podcastData[currentMusic];
        if (!window.supabase?.createClient) return;
        const liked = localStorage.getItem(podcastLikeStorageKey(podcast.podcastPath)) !== "1";
        playerLikeButton.disabled = true;
        try {
          const client = window.__tn2tnLikesClient || (window.__tn2tnLikesClient = window.supabase.createClient("https://lnjeyqwteautkvwrkgbe.supabase.co", "sb_publishable_T0lmc-JHGB-h9MXAVFEukQ_-oJ3NEpE"));
          const result = await client.rpc("set_podcast_like", {p_podcast_path:podcast.podcastPath,p_podcast_title:podcast.title,p_voter_id:getPodcastVoterId(),p_liked:liked});
          if (result.error) throw result.error;
          if (liked) localStorage.setItem(podcastLikeStorageKey(podcast.podcastPath), "1");
          else localStorage.removeItem(podcastLikeStorageKey(podcast.podcastPath));
          updatePodcastLikeCount(podcast.podcastPath, result.data);
          if (podcastData[currentMusic].podcastPath === podcast.podcastPath) {
            updatePodcastLikeButton(playerLikeButton, podcast.podcastPath);
          }
        } catch(error) {
          console.error("Could not record podcast like:", error);
          playerLikeButton.title = "Could not save like. Please try again.";
        } finally {
          playerLikeButton.disabled = false;
          updatePodcastLikeButton(playerLikeButton, podcastData[currentMusic].podcastPath);
        }
      });
    }
  return playerLikeButton;
}

  // Function to change player info
  function changePlayerInfo() {
    const playerBanner = document.querySelector('[data-player-banner]');
    const playerTitle = document.querySelector('[data-title]');
    const currentPodcast = podcastData[currentMusic];
    const playerLikeButton = ensurePlayerLikeButton();

    const likeCount = playerLikeButton.querySelector("[data-like-count]");
    likeCount.dataset.likeCount = encodeURIComponent(currentPodcast.podcastPath);
    updatePodcastLikeButton(playerLikeButton, currentPodcast.podcastPath);
    loadPodcastLikeCounts();

    const playerAlbum = document.querySelector('[data-guest]');
    const playerArtist = document.querySelector('[data-summary]');
    const images = document.querySelector('[data-image-list]');

    // Refresh the visible player details for the newly selected episode.
    playerBanner.src = currentPodcast.posterUrl;
    playerBanner.setAttribute('alt', `${currentPodcast.title} Album Poster`);
    playerTitle.textContent = currentPodcast.title;
    updatePlayerViewCount();
    playerAlbum.textContent = currentPodcast.guest;
    playerArtist.textContent = currentPodcast.summary;
  
    // Update audio source
    audioSource.src = currentPodcast.podcastPath;
    audioSource.load(); // Reload the audio source
  
    // Populate image gallery (if applicable)
    updateImageGallery(currentPodcast);
  
    // Play the music
    playMusic();
  }
  

  // Function to update image gallery
  function updateImageGallery(currentPodcast) {
    const images = document.querySelector('[data-image-list]');
    images.innerHTML = ''; // Clear existing images
  
    if (currentPodcast.images && currentPodcast.imagesNum) {
      for (let i = 0; i < currentPodcast.imagesNum; i++) {
        const imageURL = `${currentPodcast.images}${i + 1}.jpg`;
        const videoURL = `${currentPodcast.images}${i + 1}.mp4`;
  
        // Check image file
        fetch(imageURL)
          .then((response) => {
            if (response.ok) {
              images.innerHTML += `
                <li>
                  <a href="${imageURL}" data-fancybox="gallery">
                    <img class="image-item" src="${imageURL}" alt="${currentPodcast.title} Image ${i + 1}">
                  </a>
                </li>
              `;
            }
          });
  
        // Check video file
        fetch(videoURL)
          .then((response) => {
            if (response.ok) {
              images.innerHTML += `
                <li>
                  <a href="${videoURL}" data-fancybox="gallery">
                    <video class="image-item" src="${videoURL}" alt="${currentPodcast.title} Image ${i + 1}"></video>
                  </a>
                </li>
              `;
            }
          });
      }
    }
  }
  

  
  // Record one view per podcast per browser tab session, when playback actually starts.
  async function recordPodcastView() {
    const podcast = podcastData[currentMusic];
    if (!podcast || !window.supabase?.createClient) return;
    const key = "tn2tn_podcast_viewed_" + podcast.podcastPath;
    if (sessionStorage.getItem(key) === "1") return;
    try {
      const client = window.__tn2tnLikesClient || (window.__tn2tnLikesClient = window.supabase.createClient(
        "https://lnjeyqwteautkvwrkgbe.supabase.co",
        "sb_publishable_T0lmc-JHGB-h9MXAVFEukQ_-oJ3NEpE"
      ));
      const result = await client.rpc("record_podcast_view", {
        p_podcast_path: podcast.podcastPath,
        p_podcast_title: podcast.title
      });
      if (result.error) throw result.error;
      sessionStorage.setItem(key, "1");
    } catch (error) {
      console.error("Could not record podcast view:", error);
    }
  }

  // Initialize the page
document.addEventListener('DOMContentLoaded', () => {
    // Initialize audio source
    audioSource = new Audio(podcastData[currentMusic].podcastPath);
    audioSource.addEventListener('play', recordPodcastView);

    // Create video gallery and load shared like totals.
    createVideoGallery();
    // Initial player info setup
    const playerBanner = document.querySelector('[data-player-banner]');
    const playerTitle = document.querySelector('[data-title]');
    const playerAlbum = document.querySelector('[data-guest]');
    const playerArtist = document.querySelector('[data-summary]');
    const images = document.querySelector('[data-image-list]');

    const currentPodcast = podcastData[currentMusic];

    // Update player information as if first podcast was clicked
    playerBanner.src = currentPodcast.posterUrl;
    playerBanner.setAttribute('alt', `${currentPodcast.title} Album Poster`);
    playerTitle.textContent = currentPodcast.title;
    playerAlbum.textContent = currentPodcast.guest;
    playerArtist.textContent = currentPodcast.summary;

    // Set up the player like control and fetch counts on the initial page load.
    const initialLikeButton = ensurePlayerLikeButton();
    initialLikeButton.querySelector("[data-like-count]").dataset.likeCount = encodeURIComponent(currentPodcast.podcastPath);
    updatePodcastLikeButton(initialLikeButton, currentPodcast.podcastPath);
    loadPodcastLikeCounts();

    // Update playlist item to show first item as selected
    updatePlaylistItem();

    // Populate image gallery (if applicable)
    updateImageGallery(currentPodcast);

    // Update playlist progress from cookies
    updatePlaylistProgressFromCookies();

    // Ensure audio is loaded but not automatically played
    audioSource.load();
});
  
  const islive = function () {
    // Get the current podcast from podcastData array
    // Get the current podcast from podcastData array
    var currentPodcast = podcastData[currentMusic];
  
    // Get all elements with the id "live-hide"
    var liveHideElements = document.querySelectorAll("#live-hide, #download-btn");
    var liveShowElements = document.querySelectorAll("#live-show");
  
    // Check if the current podcast is live
    if (currentPodcast.live) {
      // Loop through each element and hide it
      liveHideElements.forEach(function (element) {
        element.style.display = "none";
      });
      liveShowElements.forEach(function (element) {
        element.style.display = "grid"; // or 'inline', 'flex', etc. depending on the original display value
      });
    } else {
      // Loop through each element and show it
      liveHideElements.forEach(function (element) {
        element.style.display = "grid"; // or 'inline', 'flex', etc. depending on the original display value
      });
      liveShowElements.forEach(function (element) {
        element.style.display = "none";
      });
    }
  };
  islive();
  
  document.addEventListener("DOMContentLoaded", () => {
    const toggleBtn = document.getElementById("toggleBtn");
    const galleryContainer = document.getElementById("galleryContainer");
    // Only proceed if both elements exist
    if (!toggleBtn || !galleryContainer) {
        console.warn("Gallery toggle elements not found. Skipping gallery toggle setup.");
        return;
    }
    const closeGallery = () => {
        galleryContainer.style.left = "calc(-93% - 30px)";
        toggleBtn.classList.remove("close");
        
        // Safely update text content
        const iconElement = toggleBtn.querySelector(".material-icons");
        if (iconElement) {
            iconElement.textContent = "open_menu";
        }
    };
    const openGallery = () => {
        galleryContainer.style.left = "0";
        toggleBtn.classList.add("close");
        
        // Safely update text content
        const iconElement = toggleBtn.querySelector(".material-icons");
        if (iconElement) {
            iconElement.textContent = "close_menu";
        }
    };
    const handleResize = () => {
        if (window.innerWidth > 900) {
            // For screens larger than 900px, keep the gallery open and disable toggle
            galleryContainer.style.left = "0";
        } else {
            // For screens 900px or smaller, enable toggle functionality
            closeGallery(); // Start in the closed state
        }
    };
    toggleBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        if (window.innerWidth <= 900) { // Ensure toggle works only for smaller screens
            if (galleryContainer.style.left === "0px" || galleryContainer.style.left === "0") {
                closeGallery();
            } else {
                openGallery();
            }
        }
    });
    document.body.addEventListener("click", (event) => {
        if (window.innerWidth <= 900 && (galleryContainer.style.left === "0px" || galleryContainer.style.left === "0")) {
            closeGallery();
        }
    });
    // Listen for screen resize
    window.addEventListener("resize", handleResize);
    // Initial check on page load
    handleResize();
});

// Artwork actions: hover on desktop, tap on touch devices.
(() => {
 const art = document.querySelector(".episode-artwork");
 if (!art) return;
 const banner = art.querySelector(".podcast-banner");
 const set = open => { art.classList.toggle("actions-open", open); banner.setAttribute("aria-expanded", String(open)); };
 let hideTimer; const toggle = () => { set(true); clearTimeout(hideTimer); hideTimer = setTimeout(() => set(false), 2500); };
 banner.addEventListener("click", e => { if (!e.target.closest("button,a") && matchMedia("(hover: none), (pointer: coarse)").matches) toggle(); });
 banner.addEventListener("keydown", e => { if (e.target === banner && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); toggle(); } });
 document.addEventListener("click", e => { if (!art.contains(e.target)) set(false); });
 document.addEventListener("keydown", e => { if (e.key === "Escape") set(false); });
})();
