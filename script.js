// Elementos DOM
const chatContent = document.getElementById("chat-content");
const chatForm = document.getElementById("chat-form");
const userInput = document.getElementById("user-input");
const sendButton = chatForm.querySelector('.send-button');
const typingIndicator = document.querySelector('.typing-indicator');

// Estado da aplicação
let isProcessing = false;

// Inicialização
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    setupEventListeners();
    setupTextareaAutoResize();
    focusInput();
}

function setupEventListeners() {
    // Envio do formulário
    chatForm.addEventListener("submit", handleFormSubmit);
    
    // Teclas especiais no textarea
    userInput.addEventListener('keydown', handleKeyDown);
    
    // Auto-resize do textarea
    userInput.addEventListener('input', handleTextareaResize);
    
    // Prevenir envio com botão desabilitado
    sendButton.addEventListener('click', (e) => {
        if (isProcessing) {
            e.preventDefault();
        }
    });
}

function handleKeyDown(event) {
    // Enter para enviar (sem Shift)
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        if (!isProcessing && userInput.value.trim()) {
            handleFormSubmit(event);
        }
    }
}

function handleTextareaResize() {
    // Reset height to auto to get the correct scrollHeight
    userInput.style.height = 'auto';
    
    // Set height based on scrollHeight, with min and max constraints
    const minHeight = 50; // 3.125rem in pixels
    const maxHeight = 128; // 8rem in pixels
    const newHeight = Math.min(Math.max(userInput.scrollHeight, minHeight), maxHeight);
    
    userInput.style.height = newHeight + 'px';
}

function setupTextareaAutoResize() {
    // Initial resize
    handleTextareaResize();
}

async function handleFormSubmit(event) {
    event.preventDefault();
    
    const userMessage = userInput.value.trim();
    if (!userMessage || isProcessing) {
        return;
    }
    
    // Atualizar estado
    setProcessingState(true);
    
    // Adicionar mensagem do usuário
    addMessage(userMessage, true);
    
    // Limpar input
    userInput.value = "";
    handleTextareaResize();
    
    // Mostrar indicador de digitação
    showTypingIndicator();
    
    try {
        // Buscar resposta
        const botResponse = await fetchResponse(userMessage);
        
        // Esconder indicador de digitação
        hideTypingIndicator();
        
        // Adicionar resposta do bot
        addMessage(botResponse, false);
        
    } catch (error) {
        console.error('Erro ao processar mensagem:', error);
        hideTypingIndicator();
        addMessage("Desculpe, ocorreu um erro. Tente novamente em alguns instantes.", false);
    } finally {
        // Restaurar estado
        setProcessingState(false);
        focusInput();
    }
}

function createMessageElement(message, fromUser) {
    const messageElement = document.createElement("div");
    messageElement.classList.add("chat-bubble");
    messageElement.classList.add(fromUser ? "chat-bubble-user" : "chat-bubble-bot");
    
    // Processar quebras de linha
    const processedMessage = message.replace(/\n/g, '<br>');
    messageElement.innerHTML = processedMessage;
    
    return messageElement;
}

function addMessage(message, fromUser) {
    const messageElement = createMessageElement(message, fromUser);
    chatContent.appendChild(messageElement);
    scrollToBottom();
}

function showTypingIndicator() {
    if (typingIndicator) {
        typingIndicator.classList.add('show');
        scrollToBottom();
    }
}

function hideTypingIndicator() {
    if (typingIndicator) {
        typingIndicator.classList.remove('show');
    }
}

function scrollToBottom() {
    // Smooth scroll to bottom
    setTimeout(() => {
        chatContent.scrollTo({
            top: chatContent.scrollHeight,
            behavior: 'smooth'
        });
    }, 100);
}

function setProcessingState(processing) {
    isProcessing = processing;
    sendButton.disabled = processing;
    userInput.disabled = processing;
    
    if (processing) {
        sendButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
        userInput.placeholder = "Aguarde...";
    } else {
        sendButton.innerHTML = '<i class="fas fa-arrow-up"></i>';
        userInput.placeholder = "Digite sua mensagem...";
    }
}

function focusInput() {
    if (!isProcessing) {
        userInput.focus();
    }
}

async function fetchResponse(userMessage) {
    try {
        const response = await fetch("https://backend.buildpicoapps.com/aero/run/llm-api?pk=v1-Z0FBQUFBQm5IZkJDMlNyYUVUTjIyZVN3UWFNX3BFTU85SWpCM2NUMUk3T2dxejhLSzBhNWNMMXNzZlp3c09BSTR6YW1Sc1BmdGNTVk1GY0liT1RoWDZZX1lNZlZ0Z1dqd3c9PQ==", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                prompt: userMessage
            })
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();

        if (data.status === "success") {
            return data.text || "Desculpe, não recebi uma resposta válida.";
        } else {
            throw new Error(data.message || "Erro na resposta da API");
        }
    } catch (error) {
        console.error("Erro na requisição:", error);
        
        // Mensagens de erro mais específicas
        if (error.name === 'TypeError' && error.message.includes('fetch')) {
            return "Erro de conexão. Verifique sua internet e tente novamente.";
        } else if (error.message.includes('HTTP error')) {
            return "Serviço temporariamente indisponível. Tente novamente em alguns minutos.";
        } else {
            return "Ocorreu um erro inesperado. Tente novamente.";
        }
    }
}

// Utilitários
function removeWelcomeMessage() {
    const welcomeMessage = document.querySelector('.welcome-message');
    if (welcomeMessage) {
        welcomeMessage.style.animation = 'fadeOut 0.3s ease-out';
        setTimeout(() => {
            welcomeMessage.remove();
        }, 300);
    }
}

// Remover mensagem de boas-vindas na primeira interação
let firstMessage = true;
const originalAddMessage = addMessage;
addMessage = function(message, fromUser) {
    if (firstMessage && fromUser) {
        removeWelcomeMessage();
        firstMessage = false;
    }
    originalAddMessage(message, fromUser);
};

// Adicionar animação de fade out
const style = document.createElement('style');
style.textContent = `
    @keyframes fadeOut {
        from { opacity: 1; transform: translateY(0); }
        to { opacity: 0; transform: translateY(-20px); }
    }
`;
document.head.appendChild(style);

