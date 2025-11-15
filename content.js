const observer = new MutationObserver(highlightIngredients);

function escapeRegExp(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function clearHighlights() {
  const highlightedSpans = document.querySelectorAll('span.viking-ingredient-highlight');
  
  highlightedSpans.forEach(span => {
    const parent = span.parentNode;
    if (parent) {
      parent.replaceChild(document.createTextNode(span.textContent), span);
      parent.normalize();
    }
  });

  const highlightedMeals = document.querySelectorAll('.single-meal');
  highlightedMeals.forEach(meal => {
    meal.style.backgroundColor = '';
  });
}

function highlightIngredients() {
  observer.disconnect();
  clearHighlights();

  let totalMatches = 0;

  chrome.storage.sync.get({ dislikedIngredients: [] }, (data) => {
    const ingredients = data.dislikedIngredients;
    
    if (ingredients.length > 0) {
      const mealDescriptionElements = document.querySelectorAll(
        'section.single-meal-section div.description'
      );

      const priorityItems = ingredients
        .filter(i => i.priority)
        .map(i => `\\b${escapeRegExp(i.name)}\\b`);
      
      const normalItems = ingredients
        .filter(i => !i.priority)
        .map(i => `\\p{L}*${escapeRegExp(i.name)}\\p{L}*`);
      
      const allPatterns = [...priorityItems, ...normalItems];

      if (allPatterns.length > 0) {
        const regex = new RegExp(allPatterns.join('|'), 'giu');

        mealDescriptionElements.forEach(descElement => {
          
          let matchFoundInThisMeal = false;
          const childNodes = Array.from(descElement.childNodes);
          
          childNodes.forEach(node => {
            if (node.nodeType === 3) {
              const text = node.textContent;
              
              const matches = text.match(regex);
              if (matches) {
                totalMatches += matches.length;
                matchFoundInThisMeal = true;
              }

              if (regex.test(text)) {
                const newSpan = document.createElement('span');
                newSpan.innerHTML = text.replace(regex, (match) => {
                  return `<span class="viking-ingredient-highlight" style="color: #ff5226;">${match}</span>`;
                });
                
                if (descElement.contains(node)) {
                  descElement.replaceChild(newSpan, node);
                }
              }
            }
          });

          if (matchFoundInThisMeal) {
            const mealDiv = descElement.closest('.single-meal');
            if (mealDiv) {
              mealDiv.style.backgroundColor = '#fae7e0';
            }
          }
        });
      }
    }

    chrome.runtime.sendMessage({
      action: 'updateBadgeCount',
      count: totalMatches
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  });
}

highlightIngredients();

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "runHighlight") {
    highlightIngredients();
  }
});