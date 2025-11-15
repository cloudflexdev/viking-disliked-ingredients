document.addEventListener('DOMContentLoaded', () => {
  const tabs = document.querySelectorAll('.tab-button');
  const tabContents = document.querySelectorAll('.tab-content');
  const addButton = document.getElementById('addButton');
  const ingredientInput = document.getElementById('ingredientInput');
  const statusMessage = document.getElementById('statusMessage');
  const ingredientsList = document.getElementById('ingredientsList');
  const addTab = document.getElementById('addTab');
  const listTab = document.getElementById('listTab');

  const priorityToggle = document.getElementById('priorityToggle');
  let isPriority = false;

  // --- Tab Navigation ---
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(tab.dataset.tab).classList.add('active');
      if (tab.dataset.tab === 'listTab') {
        renderIngredientsList();
      }
    });
  });

  priorityToggle.addEventListener('click', () => {
    isPriority = !isPriority;
    priorityToggle.classList.toggle('active', isPriority);
  });

  addButton.addEventListener('click', () => {
    const newIngredientName = ingredientInput.value.trim().toLowerCase();
    if (newIngredientName === '') {
      showStatus('Wpisz nazwę składnika.', 'error');
      return;
    }

    chrome.storage.sync.get({ dislikedIngredients: [] }, (data) => {
      let ingredients = data.dislikedIngredients;

      if (ingredients.some(item => item.name === newIngredientName)) {
        showStatus('Ten składnik już jest na liście.', 'error');
      } else {
        const newIngredient = {
          name: newIngredientName,
          priority: isPriority 
        };
        
        ingredients.push(newIngredient);
        
        chrome.storage.sync.set({ dislikedIngredients: ingredients }, () => {
          showStatus('Dodano: ' + newIngredientName, 'success');
          ingredientInput.value = '';
          isPriority = false; 
          priorityToggle.classList.remove('active');
          
          triggerContentScriptUpdate();
        });
      }
    });
  });

  function renderIngredientsList() {
    ingredientsList.innerHTML = '';
    
    chrome.storage.sync.get({ dislikedIngredients: [] }, (data) => {
        if (data.dislikedIngredients.length === 0) {
            const infoLi = document.createElement('li');
            infoLi.classList.add('empty-list-message'); 
            const infoBadge = document.createElement('span');
            infoBadge.textContent = 'Brak składników na liście';
            infoBadge.className = 'badge badge-info';
            infoLi.appendChild(infoBadge);
            ingredientsList.appendChild(infoLi);
            return;
        }

        data.dislikedIngredients.sort((a, b) => b.priority - a.priority);

        data.dislikedIngredients.forEach(ingredient => {
            const li = document.createElement('li');
            
            if (ingredient.priority) {
              const icon = document.createElement('span');
              icon.className = 'material-icons-outlined priority-icon';
              icon.textContent = 'priority_high';
              icon.title = 'Wyszukiwanie dosłowne (tylko całe słowo)';
              li.appendChild(icon);
            }
            
            const text = document.createElement('span');
            text.textContent = ingredient.name;
            text.classList.add('ingredient-text');
            
            const deleteBtn = document.createElement('button');
            deleteBtn.innerHTML = '<span class="material-icons-outlined">delete</span>'; 
            deleteBtn.title = 'Usuń'; 
            deleteBtn.classList.add('delete-btn');
            
            deleteBtn.addEventListener('click', () => {
                deleteIngredient(ingredient.name); 
            });
            
            li.appendChild(text);
            li.appendChild(deleteBtn);
            ingredientsList.appendChild(li);
        });
    });
  }

  function deleteIngredient(ingredientNameToDelete) {
    chrome.storage.sync.get({ dislikedIngredients: [] }, (data) => {
      const updatedIngredients = data.dislikedIngredients.filter(item => item.name !== ingredientNameToDelete);
      
      chrome.storage.sync.set({ dislikedIngredients: updatedIngredients }, () => {
        showStatus('Usunięto: ' + ingredientNameToDelete, 'success');
        
        renderIngredientsList();
        triggerContentScriptUpdate();
      });
    });
  }
  
  function showStatus(message, type) {
    statusMessage.innerHTML = ''; 
    const badge = document.createElement('span');
    badge.textContent = message;
    badge.className = `badge badge-${type}`;
    statusMessage.appendChild(badge);
    
    setTimeout(() => {
      statusMessage.innerHTML = '';
    }, 3000);
  }
  
  function triggerContentScriptUpdate() {
    chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
      if (tabs[0] && tabs[0].id) {
        chrome.tabs.sendMessage(tabs[0].id, {action: "runHighlight"});
      }
    });
  }

  if (listTab && listTab.classList.contains('active')) {
      renderIngredientsList();
  }
});