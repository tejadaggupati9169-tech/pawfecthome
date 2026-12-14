document.addEventListener("DOMContentLoaded", function () {
  var staticPets = [
    { id: "buddy", name: "Buddy", category: "Dog", age: "2 years", description: "Friendly & full of joy", image: "https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=800&q=85" },
    { id: "luna", name: "Luna", category: "Cat", age: "1 year", description: "Gentle little dreamer", image: "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=800&q=85" },
    { id: "snowball", name: "Snowball", category: "Rabbit", age: "8 months", description: "Calm & cuddly", image: "https://images.unsplash.com/photo-1585110396000-c9ffd4e4b308?auto=format&fit=crop&w=800&q=85" },
    { id: "rio", name: "Rio", category: "Parrot", age: "3 years", description: "Smart & sociable", image: "https://images.unsplash.com/photo-1552728089-57bdde30beb3?auto=format&fit=crop&w=800&q=85" },
    { id: "nemo", name: "Nemo", category: "Fish", age: "1 year", description: "Peaceful & curious", image: "https://images.unsplash.com/photo-1524704654690-b56c05c78a00?auto=format&fit=crop&w=800&q=85" },
    { id: "daisy", name: "Daisy", category: "Dog", age: "4 years", description: "Playful & affectionate", image: "https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=800&q=85" },
    { id: "milo", name: "Milo", category: "Cat", age: "2 years", description: "Curious & cuddly", image: "https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=800&q=85" },
    { id: "olive", name: "Olive", category: "Cat", age: "3 years", description: "Sweet & easygoing", image: "https://images.unsplash.com/photo-1495360010541-f48722b34f7d?auto=format&fit=crop&w=800&q=85" },
    { id: "scout", name: "Scout", category: "Dog", age: "1 year", description: "Bright & adventurous", image: "https://images.unsplash.com/photo-1517849845537-4d257902454a?auto=format&fit=crop&w=800&q=85" },
    { id: "poppy", name: "Poppy", category: "Dog", age: "6 months", description: "Bouncy & bright", image: "https://images.unsplash.com/photo-1537151608828-ea2b11777ee8?auto=format&fit=crop&w=800&q=85" },
    { id: "kiwi", name: "Kiwi", category: "Parrot", age: "4 years", description: "Curious & sociable", image: "https://images.unsplash.com/photo-1612024782955-49fae79e42bb?auto=format&fit=crop&w=800&q=85" },
    { id: "mango", name: "Mango", category: "Parrot", age: "2 years", description: "Chatty & clever", image: "https://images.unsplash.com/photo-1611477440693-a3902dbcc92e?auto=format&fit=crop&w=800&q=85" },
    { id: "dory", name: "Dory", category: "Fish", age: "1 year", description: "Peaceful & graceful", image: "https://images.unsplash.com/photo-1516408388733-2f8364f2e00b?auto=format&fit=crop&w=800&q=85" },
    { id: "bubbles", name: "Bubbles", category: "Fish", age: "8 months", description: "Lively & bright", image: "https://images.unsplash.com/photo-1679510995006-d3eac6669c82?auto=format&fit=crop&w=800&q=85" }
  ];
  var petProfiles = {
    buddy: ["Golden Retriever", "Male", "Bengaluru", 999, "Picks up new tricks fast"],
    luna: ["Domestic Shorthair", "Female", "Bengaluru", 400, "Finds the coziest nap spot"],
    snowball: ["Lionhead Rabbit", "Female", "Pune", 799, "Gentle nose boops"],
    rio: ["Indian Ringneck", "Male", "Hyderabad", 259, "Mimics cheerful sounds"],
    nemo: ["Betta Fish", "Male", "Chennai", 100, "Makes quick, graceful turns"],
    daisy: ["Beagle Mix", "Female", "Mumbai", 1200, "Brings the ball right back"],
    milo: ["Persian", "Male", "Bengaluru", 500, "Chases feather toys"],
    olive: ["Domestic Shorthair", "Female", "Pune", 600, "A+ lap cuddler"],
    scout: ["Indie Dog", "Male", "Hyderabad", 1350, "Sniffs out new adventures"],
    poppy: ["Labrador Mix", "Female", "Mumbai", 1500, "Tiny zoomies champion"],
    kiwi: ["Cockatiel", "Female", "Chennai", 479, "Shows off clever tricks"],
    mango: ["Green-cheeked Conure", "Male", "Pune", 699, "Whistles a happy tune"],
    dory: ["Blue Tang", "Female", "Chennai", 200, "Glides smoothly through the water"],
    bubbles: ["Guppy Pair", "Pair", "Bengaluru", 300, "Lively, speedy laps"]
  };
  var foodByCategory = {
    Dog: "Complete dog food",
    Cat: "Complete cat food",
    Rabbit: "Grass hay and rabbit pellets",
    Parrot: "Parrot pellets and vegetables",
    Fish: "Species-appropriate fish food"
  };
  staticPets.forEach(function (pet) {
    var profile = petProfiles[pet.id];
    pet.price = profile[3];
    pet.currency = "INR";
    pet.food = foodByCategory[pet.category];
    pet.talent = profile[4];
  });
  var searchInput = document.getElementById("petSearch");
  var sortSelect = document.getElementById("petSort");
  var resultCount = document.getElementById("petResultCount");
  var filterButtons = Array.prototype.slice.call(document.querySelectorAll(".filter-btn"));
  var emptyState = document.getElementById("emptyState");
  var clearFilters = document.getElementById("clearFilters");
  var selectedCategory = "All";
  var petsById = Object.create(null);

  if (!searchInput || !emptyState) return;

  var list = document.getElementById("petList");
  var listContainer = list && list.parentElement;

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      }[character];
    });
  }

  function getBadgeClass(category) {
    return category === "Cat" ? "badge-peach" :
      category === "Rabbit" ? "badge-yellow" :
      category === "Parrot" || category === "Fish" ? "badge-blue" : "";
  }

  function formatPrice(pet) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: pet.currency,
      maximumFractionDigits: 0
    }).format(pet.price);
  }

  function renderPet(pet) {
    var profile = petProfiles[pet.id] || [pet.category, "Ask our team", "Ask our team"];
    var badgeClass = getBadgeClass(pet.category);
    var detailIcon = pet.category === "Dog" ? "bi-sun" :
      pet.category === "Cat" ? "bi-moon" :
      pet.category === "Rabbit" ? "bi-cloud" :
      pet.category === "Fish" ? "bi-water" : "bi-chat-dots";
    var name = escapeHtml(pet.name);
    var category = escapeHtml(pet.category);
    var image = escapeHtml(String(pet.image).replace("w=800&q=85", "w=640&q=75"));
    var age = escapeHtml(pet.age);
    var description = escapeHtml(pet.description);
    var food = escapeHtml(pet.food || "Ask our team");
    var talent = escapeHtml(pet.talent || "A lovable surprise");
    var price = pet.price !== null && pet.price !== undefined && pet.currency
      ? formatPrice(pet)
      : "";
    var breed = escapeHtml(profile[0]);
    var gender = escapeHtml(profile[1]);
    var location = escapeHtml(profile[2]);
    var card = document.createElement("div");
    card.className = "col-sm-6 col-lg-4 pet-result";
    card.setAttribute("data-name", name);
    card.setAttribute("data-category", category);
    card.setAttribute("data-price", pet.price === null || pet.price === undefined ? "" : String(pet.price));
    card.innerHTML =
      '<article class="pet-card">' +
        '<div class="pet-image">' +
          '<img loading="lazy" decoding="async" src="' + image + '" alt="' + name + ', a ' + category.toLowerCase() + ' waiting for a home">' +
          '<span class="pet-badge ' + badgeClass + '">' + category + '</span>' +
          '<button class="favorite" type="button" aria-label="Save ' + name + ' to favorites" aria-pressed="false"><i class="bi bi-heart"></i></button>' +
        '</div>' +
        '<div class="pet-info">' +
          '<div class="d-flex justify-content-between align-items-center"><h3>' + name + '</h3><span class="pet-age">Age: ' + age + '</span></div>' +
          '<p><i class="bi ' + detailIcon + ' me-1"></i> ' + description + '</p>' +
          '<div class="pet-card-facts">' +
            '<span><i class="bi bi-stars me-1"></i><strong>Type:</strong> ' + breed + '</span>' +
            '<span><i class="bi bi-gender-ambiguous me-1"></i><strong>Gender:</strong> ' + gender + '</span>' +
            '<span><i class="bi bi-geo-alt me-1"></i><strong>Location:</strong> ' + location + '</span>' +
          '</div>' +
          (price ? '<span class="pet-price">Price: ' + escapeHtml(price) + '</span>' : '') +
          '<button class="pet-details-link js-details" type="button" data-pet-id="' + escapeHtml(pet.id) + '">View full details <i class="bi bi-arrow-up-right"></i></button>' +
          '<button class="pet-meet js-adopt" type="button" data-pet="' + name + '" data-pet-id="' + escapeHtml(pet.id) + '">Meet ' + name + ' <i class="bi bi-arrow-right"></i></button>' +
        '</div>' +
      '</article>';
    return card;
  }

  function applyFilters(petCards) {
    var query = searchInput.value.trim().toLocaleLowerCase();
    var visibleCount = 0;

    petCards.forEach(function (card) {
      var name = (card.getAttribute("data-name") || "").toLocaleLowerCase();
      var category = card.getAttribute("data-category");
      var matches = (selectedCategory === "All" || category === selectedCategory) && name.indexOf(query) !== -1;
      card.classList.toggle("d-none", !matches);
      if (matches) visibleCount += 1;
    });

    if (emptyState) emptyState.classList.toggle("d-none", visibleCount > 0);
    if (resultCount) {
      resultCount.textContent = visibleCount + (visibleCount === 1 ? " pet found" : " pets found");
    }
  }

  function sortPetCards() {
    var petList = document.getElementById("petList");
    if (!petList) return;
    var petCards = Array.prototype.slice.call(petList.querySelectorAll(".pet-result"));
    var sortOrder = sortSelect ? sortSelect.value : "name";

    petCards.sort(function (first, second) {
      if (sortOrder === "price-low" || sortOrder === "price-high") {
        var firstPrice = parseFloat(first.getAttribute("data-price"));
        var secondPrice = parseFloat(second.getAttribute("data-price"));
        var firstHasPrice = !isNaN(firstPrice);
        var secondHasPrice = !isNaN(secondPrice);
        if (firstHasPrice !== secondHasPrice) return firstHasPrice ? -1 : 1;
        if (firstHasPrice && firstPrice !== secondPrice) {
          return sortOrder === "price-low" ? firstPrice - secondPrice : secondPrice - firstPrice;
        }
      }
      return (first.getAttribute("data-name") || "").localeCompare(second.getAttribute("data-name") || "");
    });

    petCards.forEach(function (card) {
      petList.appendChild(card);
    });
    applyFilters(petCards);
  }

  function renderPets(pets) {
    if (!listContainer || !list) return;
    petsById = Object.create(null);
    pets.forEach(function (pet) {
      petsById[pet.id] = pet;
    });

    var oldLists = Array.prototype.slice.call(document.querySelectorAll(".pets-listing .pet-grid"));
    oldLists.forEach(function (oldList) {
      oldList.remove();
    });

    var newList = document.createElement("div");
    newList.className = "row g-4 pet-grid";
    newList.id = "petList";
    pets.forEach(function (pet) {
      newList.appendChild(renderPet(pet));
    });
    listContainer.insertBefore(newList, emptyState);
    list = newList;

    var totalCount = document.querySelector('.filter-btn[data-category="All"] span');
    if (totalCount) totalCount.textContent = String(pets.length).padStart(2, "0");
    sortPetCards();
  }

  if (window.location.protocol === "file:" ||
      (window.location.port !== "5000" && window.location.port !== "")) {
    renderPets(staticPets);
  } else {
    fetch("/api/pets")
      .then(function (response) {
        if (!response.ok) throw new Error("Pet API returned " + response.status);
        return response.json();
      })
      .then(function (pets) {
        if (!Array.isArray(pets)) throw new Error("Pet API returned an invalid response");
        renderPets(pets);
      })
      .catch(function (error) {
        console.error("Could not load pets:", error);
        renderPets(staticPets);
      });
  }

  filterButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      selectedCategory = button.getAttribute("data-category") || "All";
      filterButtons.forEach(function (filter) {
        var isSelected = filter === button;
        filter.classList.toggle("active", isSelected);
        filter.setAttribute("aria-pressed", String(isSelected));
      });
      applyFilters(Array.prototype.slice.call(document.querySelectorAll(".pet-result")));
    });
  });

  searchInput.addEventListener("input", function () {
    applyFilters(Array.prototype.slice.call(document.querySelectorAll(".pet-result")));
  });

  if (sortSelect) sortSelect.addEventListener("change", sortPetCards);

  if (clearFilters) {
    clearFilters.addEventListener("click", function () {
      selectedCategory = "All";
      searchInput.value = "";
      filterButtons.forEach(function (button) {
        var isAll = button.getAttribute("data-category") === "All";
        button.classList.toggle("active", isAll);
        button.setAttribute("aria-pressed", String(isAll));
      });
      applyFilters(Array.prototype.slice.call(document.querySelectorAll(".pet-result")));
      searchInput.focus();
    });
  }

  var requestedCategory = new URLSearchParams(window.location.search).get("category");
  if (requestedCategory) {
    var matchingButton = filterButtons.find(function (button) {
      return button.getAttribute("data-category").toLocaleLowerCase() === requestedCategory.toLocaleLowerCase();
    });
    if (matchingButton) matchingButton.click();
  }

  document.addEventListener("click", function (event) {
    var detailsButton = event.target.closest(".js-details");
    if (detailsButton) {
      var pet = petsById[detailsButton.getAttribute("data-pet-id")];
      var modalElement = document.getElementById("petDetailsModal");
      if (!pet || !modalElement || !window.bootstrap) {
        console.error("Could not open pet details for this listing.");
        return;
      }

      var category = document.getElementById("petDetailsCategory");
      var title = document.getElementById("petDetailsTitleText");
      var image = document.getElementById("petDetailsImage");
      var age = document.getElementById("petDetailsAge");
      var description = document.getElementById("petDetailsDescription");
      var food = document.getElementById("petDetailsFood");
      var talent = document.getElementById("petDetailsTalent");
      var price = document.getElementById("petDetailsPrice");
      var meetButton = document.getElementById("petDetailsMeet");

      category.className = "pet-profile-category pet-badge " + getBadgeClass(pet.category);
      category.textContent = pet.category;
      title.textContent = pet.name;
      image.src = pet.image;
      image.alt = pet.name + ", a " + pet.category.toLowerCase() + " waiting for a home";
      age.textContent = pet.age;
      description.textContent = pet.description;
      food.textContent = pet.food;
      talent.textContent = pet.talent;
      price.textContent = pet.price !== null && pet.currency ? formatPrice(pet) : "Ask our team";
      meetButton.querySelector("[data-meet-label]").textContent = "Meet " + pet.name;
      meetButton.setAttribute("data-pet", pet.name);
      meetButton.setAttribute("data-pet-id", pet.id);

      window.bootstrap.Modal.getOrCreateInstance(modalElement).show();
      return;
    }

    var favorite = event.target.closest(".favorite");
    if (favorite) {
      favorite.classList.toggle("is-liked");
      favorite.setAttribute("aria-pressed", String(favorite.classList.contains("is-liked")));
      var icon = favorite.querySelector("i");
      if (icon) {
        icon.classList.toggle("bi-heart");
        icon.classList.toggle("bi-heart-fill");
      }
      return;
    }

    var adoptButton = event.target.closest(".js-adopt");
    if (adoptButton) {
      var petId = adoptButton.getAttribute("data-pet-id");
      if (!petId) {
        console.error("Could not start an adoption application without a pet.");
        return;
      }
      window.location.href = "adoption.html?pet=" + encodeURIComponent(petId);
    }
  });
});
