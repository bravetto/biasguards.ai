// Cursor.ai BiasGuard Integration
// Intercepts BiasGuard pings and posts enhanced analysis to chat

// Import our enhanced BiasGuard
const { fullCheck } = require('../src/lib/simple-biasguard.js');

class CursorBiasGuardIntegration {
  constructor() {
    this.isEnabled = true;
    this.lastAnalyzedText = '';
    this.init();
  }

  init() {
    // Listen for Cursor BiasGuard notifications
    this.observeNotifications();
    // Hook into AI response completion
    this.hookAIResponses();
  }

  observeNotifications() {
    // Watch for BiasGuard notification elements
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (this.isBiasGuardNotification(node)) {
            this.handleBiasGuardPing(node);
          }
        });
      });
    });

    // Observe document for BiasGuard notifications
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  isBiasGuardNotification(node) {
    if (!node.textContent) return false;
    
    // Check for BiasGuard notification patterns
    const text = node.textContent.toLowerCase();
    return (
      text.includes('biasguard') && 
      (text.includes('low') || text.includes('med') || text.includes('high') ||
       text.includes('bias score') || text.includes('patterns'))
    );
  }

  hookAIResponses() {
    // Hook into AI response completion events
    window.addEventListener('ai-response-complete', (event) => {
      if (event.detail && event.detail.text) {
        this.analyzeResponse(event.detail.text);
      }
    });

    // Fallback: Monitor chat for new AI responses
    this.monitorChatUpdates();
  }

  monitorChatUpdates() {
    const chatObserver = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (this.isAIResponse(node)) {
            const text = this.extractResponseText(node);
            if (text && text !== this.lastAnalyzedText) {
              this.analyzeResponse(text);
            }
          }
        });
      });
    });

    // Find chat container and observe
    const chatContainer = this.findChatContainer();
    if (chatContainer) {
      chatObserver.observe(chatContainer, {
        childList: true,
        subtree: true
      });
    }
  }

  handleBiasGuardPing(notificationNode) {
    // Extract the last AI response text
    const lastResponse = this.getLastAIResponse();
    if (lastResponse) {
      this.analyzeResponse(lastResponse);
    }
  }

  analyzeResponse(responseText) {
    if (!responseText || responseText === this.lastAnalyzedText) return;
    
    this.lastAnalyzedText = responseText;
    
    // Run our enhanced BiasGuard analysis
    const analysis = fullCheck(responseText);
    
    // Only post if bias detected (user said "doesn't ping on good")
    if (!analysis.includes('🟢 GOOD')) {
      this.postToChat(analysis);
    }
  }

  postToChat(analysis) {
    // Create enhanced BiasGuard message
    const message = `🛡️ **BiasGuard Analysis**\n\`\`\`\n${analysis}\n\`\`\``;
    
    // Try multiple methods to post to chat
    this.tryPostMethods(message);
  }

  tryPostMethods(message) {
    // Method 1: Direct chat input
    if (this.postToChatInput(message)) return;
    
    // Method 2: Custom notification
    if (this.showCustomNotification(message)) return;
    
    // Method 3: Console fallback
    console.log('[BiasGuard Enhanced]', message);
  }

  postToChatInput(message) {
    try {
      const chatInput = document.querySelector('textarea[placeholder*="chat"], textarea[placeholder*="message"], .chat-input textarea');
      if (chatInput) {
        chatInput.value = message;
        chatInput.dispatchEvent(new Event('input', { bubbles: true }));
        
        // Try to find and click send button
        const sendButton = document.querySelector('button[type="submit"], .send-button, button:has(svg)');
        if (sendButton) {
          sendButton.click();
          return true;
        }
      }
    } catch (e) {
      console.log('Chat input method failed:', e);
    }
    return false;
  }

  showCustomNotification(message) {
    try {
      // Create floating notification
      const notification = document.createElement('div');
      notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #1a1a1a;
        color: #fff;
        padding: 12px 16px;
        border-radius: 8px;
        border-left: 4px solid #ff6b6b;
        font-family: monospace;
        font-size: 12px;
        white-space: pre-wrap;
        z-index: 10000;
        max-width: 400px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      `;
      notification.textContent = message;
      
      // Auto-remove after 10 seconds
      setTimeout(() => {
        if (notification.parentNode) {
          notification.parentNode.removeChild(notification);
        }
      }, 10000);
      
      // Add click to dismiss
      notification.addEventListener('click', () => {
        if (notification.parentNode) {
          notification.parentNode.removeChild(notification);
        }
      });
      
      document.body.appendChild(notification);
      return true;
    } catch (e) {
      console.log('Custom notification failed:', e);
    }
    return false;
  }

  // Helper methods
  findChatContainer() {
    const selectors = [
      '.chat-container',
      '.messages-container', 
      '[data-testid="chat"]',
      '.conversation-container'
    ];
    
    for (const selector of selectors) {
      const element = document.querySelector(selector);
      if (element) return element;
    }
    return document.body;
  }

  isAIResponse(node) {
    if (!node.textContent) return false;
    const text = node.textContent;
    return text.length > 50 && !text.includes('[BiasGuard]');
  }

  extractResponseText(node) {
    return node.textContent || '';
  }

  getLastAIResponse() {
    // Try to find the last AI response in chat
    const responses = document.querySelectorAll('.message, .chat-message, .response');
    if (responses.length > 0) {
      const lastResponse = responses[responses.length - 1];
      return lastResponse.textContent;
    }
    return null;
  }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    new CursorBiasGuardIntegration();
  });
} else {
  new CursorBiasGuardIntegration();
}

// Export for manual initialization
window.CursorBiasGuardIntegration = CursorBiasGuardIntegration; 