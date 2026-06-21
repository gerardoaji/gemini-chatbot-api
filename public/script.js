const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');
const submitButton = form.querySelector('button[type="submit"]');

// Maintain the conversation history in memory for the Gemini API
const conversation = [];

form.addEventListener('submit', async function (e) {
  e.preventDefault();

  const userMessage = input.value.trim();
  if (!userMessage) return;

  // 1. Add the user's message to the chat box
  appendMessage('user', userMessage);
  input.value = '';

  // 2. Add the user's message to the conversation history
  conversation.push({ role: 'user', text: userMessage });

  // 3. Show a temporary loading animation (CSS typing indicator)
  const thinkingMessageEl = appendMessage('bot', '');
  thinkingMessageEl.innerHTML = `
    <div class="typing-indicator">
      <span></span>
      <span></span>
      <span></span>
    </div>
  `;

  // Disable form inputs to prevent duplicate submissions while waiting
  setInputDisabledState(true);

  try {
    // 4. Send the user's message as a POST request to /api/chat
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ conversation })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    // 5. When response arrives, replace the loading animation with the parsed AI markdown reply
    if (data && data.result) {
      // Use marked.parse to convert Markdown response from API to clean HTML
      thinkingMessageEl.innerHTML = marked.parse(data.result);
      // Add the model's reply to the conversation history
      conversation.push({ role: 'model', text: data.result });
    } else {
      // Handle the case where no result is received
      thinkingMessageEl.textContent = 'Sorry, no response received.';
      // Remove the last user message to keep conversation history valid/alternating
      conversation.pop();
    }
  } catch (error) {
    console.error('Error fetching chat response:', error);
    // 6. If an error occurs, show the error message
    thinkingMessageEl.textContent = 'Failed to get response from server.';
    // Remove the last user message to keep conversation history valid/alternating
    conversation.pop();
  } finally {
    // Re-enable form inputs
    setInputDisabledState(false);
    input.focus();
    // Scroll chatBox to bottom as the message content has changed
    chatBox.scrollTop = chatBox.scrollHeight;
  }
});

function appendMessage(sender, text) {
  const msg = document.createElement('div');
  msg.classList.add('message', sender);
  msg.textContent = text;
  chatBox.appendChild(msg);
  chatBox.scrollTop = chatBox.scrollHeight;
  return msg;
}

function setInputDisabledState(disabled) {
  input.disabled = disabled;
  if (submitButton) {
    submitButton.disabled = disabled;
  }
}

