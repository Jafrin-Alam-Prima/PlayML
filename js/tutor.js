/**
 * PlayML - AI Tutor Overlay
 */

document.addEventListener('DOMContentLoaded', () => {
    const tutorPanel = document.getElementById('ai-tutor');
    const toggleBtn = document.getElementById('tutor-toggle');
    const closeBtn = document.getElementById('close-tutor');
    const sendBtn = document.getElementById('tutor-send');
    const inputField = document.getElementById('tutor-chat-input');
    const chatWindow = document.getElementById('tutor-messages');

    let isOpen = false;

    // Hardcoded knowledge base mapping keywords -> responses
    const knowledgeBase = {
        'linear regression': "Linear regression finds the best-fitting straight line through data. It's like finding a slope that minimizes the average squared distance (MSE) to all points.",
        'logistic regression': "Logistic regression is actually for classification! It uses a sigmoid function to output a probability between 0 and 1, separating data with a boundary.",
        'k-means': "K-Means is unsupervised. It groups data into K clusters. Centroids move to the center of their assigned points, repeating until they stop moving.",
        'neural network': "Neural networks are made of layers. Non-linear activation functions (like ReLU or Sigmoid) allow them to learn complex patterns like XOR that straight lines can't solve.",
        'decision tree': "Decision trees split data along axes. They look for splits that maximize the 'purity' of the resulting groups, often measured using Gini Impurity.",
        'loss': "Loss measures how wrong the model is. For regression, we use Mean Squared Error (MSE). For classification, Binary Cross-Entropy (BCE) is standard.",
        'activation': "Activation functions decide if a neuron should 'fire'. Without them, a neural network would just be a series of linear equations (a very deep linear regression).",
        'epoch': "One epoch means the model has seen the entire dataset exactly once during training.",
        'learning rate': "Learning rate is the step size. If it's too high, the model overshoots and fails. If too low, it takes forever to learn."
    };

    function toggleTutor() {
        isOpen = !isOpen;
        if (isOpen) {
            tutorPanel.classList.remove('hidden');
            inputField.focus();
            
            // Context-aware greeting
            const activeModule = window.App ? window.App.getActiveModuleId() : null;
            if (activeModule) {
                const topic = activeModule.replace('-', ' ');
                appendMessage(`bot`, `Looks like you're exploring **${topic}**. Need help?`);
            }
        } else {
            tutorPanel.classList.add('hidden');
        }
    }

    function sendMessage() {
        const text = inputField.value.trim();
        if (!text) return;

        appendMessage('user', text);
        inputField.value = '';

        // Simulate thinking delay
        setTimeout(() => {
            getBotResponse(text);
        }, 600);
    }

    function appendMessage(sender, text) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `message ${sender === 'bot' ? 'system' : 'user'}`;
        
        // Simple markdown bold formatting
        const formattedText = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        msgDiv.innerHTML = formattedText;
        
        chatWindow.appendChild(msgDiv);
        chatWindow.scrollTop = chatWindow.scrollHeight;
    }

    function getBotResponse(userMsg) {
        const query = userMsg.toLowerCase();
        let foundResponse = null;

        for (const [key, response] of Object.entries(knowledgeBase)) {
            if (query.includes(key)) {
                foundResponse = response;
                break;
            }
        }

        if (foundResponse) {
            appendMessage('bot', foundResponse);
        } else {
            const genericResponses = [
                "That's a great question! Try experimenting with the sliders to see what happens.",
                "I'm a simple demo tutor, but I recommend playing with the Learning Rate to see how it affects training.",
                "In machine learning, sometimes the best way to understand is to watch the visualizations carefully during training.",
                "I didn't quite catch that. Try asking about 'neural networks', 'loss', 'epochs', or 'learning rate'."
            ];
            appendMessage('bot', genericResponses[Math.floor(Math.random() * genericResponses.length)]);
        }
    }

    // Listeners
    if (toggleBtn) toggleBtn.addEventListener('click', toggleTutor);
    if (closeBtn) closeBtn.addEventListener('click', toggleTutor);
    if (sendBtn) sendBtn.addEventListener('click', sendMessage);
    if (inputField) {
        inputField.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') sendMessage();
        });
    }
});
