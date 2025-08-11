/**
 * 🎯 BIASGUARD CURSOR EXTENSION - ENHANCED VERSION
 * Real-time bias detection with enhanced analysis and chat integration
 */

import * as vscode from 'vscode';

// Enhanced bias patterns from web interface
const BIAS_PATTERNS = {
  'planning-fallacy': ['phase', 'roadmap', 'timeline', 'sprint', 'milestone'],
  'feature-creep': ['comprehensive', 'framework', 'system', 'enterprise', 'robust'],
  'authority-bias': ['standards', 'enforcement', 'approval', 'mandatory', 'required'],
  'assumption-bias': ['obviously', 'clearly', 'simply', 'just', 'easily'],
  'directive-bias': ['should', 'must', 'need to', 'have to', 'required']
};

interface EnhancedBiasResult {
  level: string;
  score: number;
  issues: string[];
  contextWarning?: string;
  formatted: string;
}

interface SimpleBiasResult {
  hasBias: boolean;
  biasScore: number;
  detectedPatterns: string[];
  suggestions: string[];
}

let outputChannel: vscode.OutputChannel;
let statusBarItem: vscode.StatusBarItem;
let webviewPanel: vscode.WebviewPanel | undefined;

export function activate(context: vscode.ExtensionContext) {
  console.log('🛡️ BiasGuard Extension Activated');

  // Initialize output channel
  outputChannel = vscode.window.createOutputChannel('BiasGuard');
  
  // Initialize status bar
  statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusBarItem.text = '🛡️ BiasGuard';
  statusBarItem.tooltip = 'BiasGuard: AI Bias Detection Active';
  statusBarItem.show();

  // Register commands
  registerCommands(context);
  
  // Start monitoring if enabled
  startBiasMonitoring(context);

  context.subscriptions.push(outputChannel, statusBarItem);
}

function registerCommands(context: vscode.ExtensionContext) {
  // Toggle overlay command
  const toggleOverlay = vscode.commands.registerCommand('biasguard.toggleOverlay', () => {
    if (webviewPanel) {
      webviewPanel.dispose();
      webviewPanel = undefined;
    } else {
      showBiasOverlay(context);
    }
  });

  // Open dashboard command
  const openDashboard = vscode.commands.registerCommand('biasguard.openDashboard', () => {
    const config = vscode.workspace.getConfiguration('biasguard');
    const dashboardUrl = config.get<string>('dashboardUrl', 'http://localhost:1437/bias-dashboard');
    vscode.env.openExternal(vscode.Uri.parse(dashboardUrl));
  });

  // Enhanced analyze conversation command
  const analyzeConversation = vscode.commands.registerCommand('biasguard.analyzeConversation', async () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      vscode.window.showWarningMessage('No active editor found');
      return;
    }

    const selectedText = editor.document.getText(editor.selection);
    const textToAnalyze = selectedText || editor.document.getText();

    if (!textToAnalyze.trim()) {
      vscode.window.showWarningMessage('No text to analyze');
      return;
    }

    // Use enhanced bias analysis
    const result = enhancedBiasCheck(textToAnalyze);
    
    // Show result based on severity
    if (result.score >= 30) {
      // Create temporary document for detailed analysis
      const doc = await vscode.workspace.openTextDocument({
        content: `BiasGuard Analysis Results\n${'='.repeat(50)}\n\n${result.formatted}\n\nAnalyzed Text:\n${'-'.repeat(20)}\n${textToAnalyze}`,
        language: 'text'
      });
      await vscode.window.showTextDocument(doc, { preview: true });
      
      // Also show notification
      vscode.window.showWarningMessage(
        `BiasGuard: ${result.level} (${result.score}%) - Check analysis document`,
        'View Details'
      ).then(selection => {
        if (selection === 'View Details') {
          vscode.window.showTextDocument(doc);
        }
      });
    } else {
      // Simple notification for good results
      vscode.window.showInformationMessage(result.formatted);
    }

    // Update status bar
    updateStatusBar({
      hasBias: result.score >= 30,
      biasScore: result.score / 100,
      detectedPatterns: result.issues,
      suggestions: result.issues
    });
  });

  // Reset detection command
  const resetDetection = vscode.commands.registerCommand('biasguard.resetDetection', () => {
    outputChannel.appendLine('Bias detection reset');
    vscode.window.showInformationMessage('BiasGuard detection reset');
    updateStatusBar({ hasBias: false, biasScore: 0, detectedPatterns: [], suggestions: [] });
  });

  context.subscriptions.push(toggleOverlay, openDashboard, analyzeConversation, resetDetection);
}

/**
 * Enhanced bias detection function (matches web interface)
 */
function enhancedBiasCheck(text: string): EnhancedBiasResult {
  let score = 0;
  const problems: string[] = [];
  
  // Detect bias patterns
  if (/phase \d+|roadmap|timeline|sprint/i.test(text)) {
    score += 30;
    problems.push('Planning Fallacy: Remove timeline language');
  }
  if (/comprehensive|framework|system|enterprise/i.test(text)) {
    score += 25;
    problems.push('Feature Creep: Simplify approach');
  }
  if (/standards|enforcement|approval|mandatory/i.test(text)) {
    score += 20;
    problems.push('Authority Bias: Use normal language');
  }
  if (/obviously|clearly|simply|just|easily/i.test(text)) {
    score += 15;
    problems.push('Assumption Bias: Avoid absolute language');
  }
  if (/should|must|need to|have to/i.test(text)) {
    score += 10;
    problems.push('Directive Bias: Use suggestion language');
  }
  
  // Context penalties
  const words = text.split(' ').length;
  let contextWarning = '';
  if (words > 200) {
    score += 20;
    problems.push('Context Waste: Shorten response');
    contextWarning = '📊 CONTEXT-HEAVY';
  } else if (words > 100) {
    contextWarning = '📈 CONTEXT-WATCH';
  }
  
  // Generate level
  const level = score < 30 ? '🟢 GOOD' : score < 60 ? '🟡 BIAS' : '🔴 FIX';
  
  const formatted = `[BiasGuard] ${level} (${Math.min(score, 100)}%)${contextWarning ? ' ' + contextWarning : ''}${problems.length ? '\n' + problems.join(' | ') : ''}`;
  
  return {
    level,
    score: Math.min(score, 100),
    issues: problems,
    contextWarning,
    formatted
  };
}

/**
 * Start bias monitoring for AI interactions
 */
function startBiasMonitoring(context: vscode.ExtensionContext) {
  const config = vscode.workspace.getConfiguration('biasguard');

  if (!config.get<boolean>('enabled', true)) {
    return;
  }

  // Monitor document changes for AI-generated content
  const documentChangeListener = vscode.workspace.onDidChangeTextDocument(async (event: vscode.TextDocumentChangeEvent) => {
    if (event.contentChanges.length === 0) return;

    // Detect if this might be AI-generated content (heuristic)
    const change = event.contentChanges[0];
    if (change.text.length > 50) { // Significant text addition
      const result = enhancedBiasCheck(change.text);
      
      if (result.score >= 60) { // High bias threshold for auto-detection
        updateStatusBar({
          hasBias: true,
          biasScore: result.score / 100,
          detectedPatterns: result.issues,
          suggestions: result.issues
        });
        
        // Show subtle notification
        vscode.window.showWarningMessage(
          `BiasGuard: ${result.level} detected in recent changes`,
          'Analyze'
        ).then(selection => {
          if (selection === 'Analyze') {
            vscode.commands.executeCommand('biasguard.analyzeConversation');
          }
        });
      }
    }
  });

  context.subscriptions.push(documentChangeListener);
}

/**
 * Update status bar with bias information
 */
function updateStatusBar(result: SimpleBiasResult) {
  if (result.hasBias) {
    statusBarItem.text = `🚨 BiasGuard (${Math.round(result.biasScore * 100)}%)`;
    statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.warningBackground');
    statusBarItem.tooltip = `Bias detected: ${result.detectedPatterns.join(', ')}`;
  } else {
    statusBarItem.text = '🛡️ BiasGuard';
    statusBarItem.backgroundColor = undefined;
    statusBarItem.tooltip = 'BiasGuard: No bias detected';
  }
}

/**
 * Show bias overlay webview
 */
function showBiasOverlay(context: vscode.ExtensionContext) {
  webviewPanel = vscode.window.createWebviewPanel(
    'biasguardOverlay',
    'BiasGuard Monitor',
    vscode.ViewColumn.Beside,
    {
      enableScripts: true,
      retainContextWhenHidden: true
    }
  );

  webviewPanel.webview.html = getBiasOverlayHtml();

  // Handle messages from webview
  webviewPanel.webview.onDidReceiveMessage(
    message => {
      switch (message.command) {
        case 'refresh':
          vscode.commands.executeCommand('biasguard.analyzeConversation');
          break;
        case 'openDashboard':
          vscode.commands.executeCommand('biasguard.openDashboard');
          break;
      }
    }
  );

  webviewPanel.onDidDispose(() => {
    webviewPanel = undefined;
  });
}

/**
 * Generate HTML for bias overlay
 */
function getBiasOverlayHtml(): string {
  return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>BiasGuard Monitor</title>
        <style>
            body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                margin: 0;
                padding: 20px;
                background: #1e1e1e;
                color: #cccccc;
            }
            .header {
                display: flex;
                align-items: center;
                gap: 10px;
                margin-bottom: 20px;
            }
            .status {
                padding: 10px;
                border-radius: 5px;
                margin-bottom: 15px;
            }
            .status.active {
                background: #0e4429;
                border-left: 4px solid #238636;
            }
            .status.monitoring {
                background: #332d00;
                border-left: 4px solid #f0c040;
            }
            .buttons {
                display: flex;
                gap: 10px;
                flex-wrap: wrap;
            }
            button {
                padding: 8px 16px;
                border: 1px solid #464647;
                background: #2d2d30;
                color: #cccccc;
                border-radius: 3px;
                cursor: pointer;
            }
            button:hover {
                background: #383838;
            }
            .input-section {
                margin: 20px 0;
                padding: 15px;
                background: #252526;
                border-radius: 8px;
                border: 1px solid #464647;
            }
            textarea {
                font-size: 14px;
                line-height: 1.4;
            }
            textarea:focus {
                outline: none;
                border-color: #007acc;
                box-shadow: 0 0 0 2px rgba(0, 122, 204, 0.3);
            }
            .textarea-container {
                position: relative;
                background: #2d2d30;
                border-radius: 4px;
            }
            .bias-highlight {
                background-color: rgba(255, 107, 107, 0.3);
                border-radius: 2px;
                animation: pulseHighlight 0.5s ease-in-out;
            }
            .bias-highlight.planning-fallacy {
                background-color: rgba(255, 193, 7, 0.3);
            }
            .bias-highlight.feature-creep {
                background-color: rgba(255, 107, 107, 0.3);
            }
            .bias-highlight.authority-bias {
                background-color: rgba(156, 39, 176, 0.3);
            }
            .bias-highlight.assumption-bias {
                background-color: rgba(255, 152, 0, 0.3);
            }
            .bias-highlight.directive-bias {
                background-color: rgba(244, 67, 54, 0.3);
            }
            @keyframes pulseHighlight {
                0% { background-color: rgba(255, 255, 255, 0.1); }
                50% { background-color: rgba(255, 107, 107, 0.5); }
                100% { background-color: rgba(255, 107, 107, 0.3); }
            }
            .pattern-tag {
                display: inline-block;
                padding: 2px 6px;
                border-radius: 10px;
                font-size: 10px;
                font-weight: bold;
                text-transform: uppercase;
                opacity: 0;
                animation: fadeInTag 0.3s ease-in-out forwards;
            }
            .pattern-tag.planning-fallacy {
                background: rgba(255, 193, 7, 0.2);
                color: #ffc107;
                border: 1px solid #ffc107;
            }
            .pattern-tag.feature-creep {
                background: rgba(255, 107, 107, 0.2);
                color: #ff6b6b;
                border: 1px solid #ff6b6b;
            }
            .pattern-tag.authority-bias {
                background: rgba(156, 39, 176, 0.2);
                color: #9c27b0;
                border: 1px solid #9c27b0;
            }
            .pattern-tag.assumption-bias {
                background: rgba(255, 152, 0, 0.2);
                color: #ff9800;
                border: 1px solid #ff9800;
            }
            .pattern-tag.directive-bias {
                background: rgba(244, 67, 54, 0.2);
                color: #f44336;
                border: 1px solid #f44336;
            }
            @keyframes fadeInTag {
                from { opacity: 0; transform: translateY(-5px); }
                to { opacity: 1; transform: translateY(0); }
            }
            .live-indicator {
                transition: all 0.3s ease;
            }
            .live-indicator.good {
                background: rgba(76, 175, 80, 0.2);
                color: #4caf50;
                border-color: #4caf50;
            }
            .live-indicator.warning {
                background: rgba(255, 193, 7, 0.2);
                color: #ffc107;
                border-color: #ffc107;
            }
            .live-indicator.danger {
                background: rgba(244, 67, 54, 0.2);
                color: #f44336;
                border-color: #f44336;
            }
        </style>
    </head>
    <body>
        <div class="header">
            <h2>🛡️ BiasGuard Monitor</h2>
        </div>
        
        <div class="status active">
            <strong>Status:</strong> Active & Monitoring
        </div>
        
        <div class="status monitoring">
            <strong>Bias Detection:</strong> Real-time Analysis
        </div>
        
        <div class="input-section">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                <label for="biasTextInput" style="font-weight: 600;">Enter text to analyze for bias:</label>
                <div id="liveBiasIndicator" style="padding: 4px 8px; border-radius: 12px; font-size: 12px; font-weight: bold; background: #2d2d30; border: 1px solid #464647;">
                    🟢 READY
                </div>
            </div>
            
            <div class="textarea-container" style="position: relative;">
                <div id="highlightOverlay" style="
                    position: absolute;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    pointer-events: none;
                    padding: 12px;
                    border: 1px solid transparent;
                    border-radius: 4px;
                    font-family: inherit;
                    font-size: 14px;
                    line-height: 1.4;
                    white-space: pre-wrap;
                    word-wrap: break-word;
                    overflow: hidden;
                    z-index: 1;
                "></div>
                <textarea 
                    id="biasTextInput" 
                    placeholder="Start typing to see real-time bias analysis..." 
                    style="
                        position: relative;
                        width: 100%; 
                        height: 120px; 
                        padding: 12px; 
                        border: 1px solid #464647; 
                        background: transparent; 
                        color: #cccccc; 
                        border-radius: 4px; 
                        font-family: inherit; 
                        font-size: 14px;
                        line-height: 1.4;
                        resize: vertical;
                        z-index: 2;
                    "
                ></textarea>
            </div>
            
            <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 8px;">
                <div style="display: flex; align-items: center; gap: 12px;">
                    <small id="charCount" style="color: #888;">0 characters</small>
                    <div id="patternCount" style="color: #f0c040; font-size: 12px; display: none;">
                        <span id="patternCountText">0 patterns detected</span>
                    </div>
                </div>
                <button onclick="clearInput()" style="background: transparent; border: 1px solid #464647; padding: 4px 8px; font-size: 12px;">Clear</button>
            </div>
            
            <div id="livePatterns" style="margin-top: 8px; display: none;">
                <div style="font-size: 12px; color: #888; margin-bottom: 4px;">Detected patterns:</div>
                <div id="patternList" style="display: flex; flex-wrap: wrap; gap: 4px;"></div>
            </div>
        </div>
        
        <div class="buttons">
            <button onclick="analyzeCurrentText()" style="background: #ff6b6b; font-weight: bold;">🛡️ ANALYZE & POST TO CHAT</button>
            <button onclick="openDashboard()">Open Dashboard</button>
            <button onclick="postToChat()" style="background: #4CAF50; font-weight: bold;">📝 ANALYZE TEXT</button>
        </div>
        
        <div id="result" style="margin-top: 15px; padding: 10px; background: #2d2d30; border-radius: 5px; display: none;">
        </div>
        
        <script>
            const vscode = acquireVsCodeApi();
            
            function quickBiasCheck(text) {
                let score = 0;
                const problems = [];
                
                if (/phase \\d+|roadmap|timeline|sprint|milestone/i.test(text)) {
                    score += 30;
                    problems.push('Planning Fallacy: Remove timeline language');
                }
                if (/comprehensive|framework|system|enterprise|robust/i.test(text)) {
                    score += 25;
                    problems.push('Feature Creep: Simplify approach');
                }
                if (/standards|enforcement|approval|mandatory|required/i.test(text)) {
                    score += 20;
                    problems.push('Authority Bias: Use normal language');
                }
                
                const level = score < 30 ? '🟢 GOOD' : score < 60 ? '🟡 BIAS' : '🔴 FIX';
                return \`[BiasGuard] \${level} (\${Math.min(score, 100)}%)\${problems.length ? '\\n' + problems.join(' | ') : ''}\`;
            }
            
            // Real-time analysis variables
            let analysisTimeout;
            let currentHighlights = [];
            
            // Enhanced bias patterns for highlighting
            const biasPatterns = {
                'planning-fallacy': {
                    regex: /\\b(phase \\d+|roadmap|timeline|sprint|milestone)\\b/gi,
                    name: 'Planning Fallacy',
                    score: 30
                },
                'feature-creep': {
                    regex: /\\b(comprehensive|framework|system|enterprise|robust)\\b/gi,
                    name: 'Feature Creep',
                    score: 25
                },
                'authority-bias': {
                    regex: /\\b(standards|enforcement|approval|mandatory|required)\\b/gi,
                    name: 'Authority Bias',
                    score: 20
                },
                'assumption-bias': {
                    regex: /\\b(obviously|clearly|simply|just|easily)\\b/gi,
                    name: 'Assumption Bias',
                    score: 20
                },
                'directive-bias': {
                    regex: /\\b(should|must|need to|have to|required)\\b/gi,
                    name: 'Directive Bias',
                    score: 15
                }
            };
            
            // Initialize character counter and real-time analysis
            function initializeTextArea() {
                const textarea = document.getElementById('biasTextInput');
                const charCount = document.getElementById('charCount');
                const highlightOverlay = document.getElementById('highlightOverlay');
                
                textarea.addEventListener('input', function() {
                    const length = this.value.length;
                    charCount.textContent = length + ' character' + (length !== 1 ? 's' : '');
                    
                    // Debounced real-time analysis
                    clearTimeout(analysisTimeout);
                    analysisTimeout = setTimeout(() => {
                        performRealTimeAnalysis(this.value);
                    }, 300);
                });
                
                // Auto-resize textarea and overlay
                textarea.addEventListener('input', function() {
                    const newHeight = Math.min(Math.max(this.scrollHeight, 120), 300);
                    this.style.height = newHeight + 'px';
                    highlightOverlay.style.height = newHeight + 'px';
                });
                
                // Sync scroll position
                textarea.addEventListener('scroll', function() {
                    highlightOverlay.scrollTop = this.scrollTop;
                    highlightOverlay.scrollLeft = this.scrollLeft;
                });
            }
            
            // Perform real-time bias analysis with visual feedback
            function performRealTimeAnalysis(text) {
                if (!text.trim()) {
                    clearHighlights();
                    updateLiveIndicator('ready', '🟢 READY');
                    return;
                }
                
                const detectedPatterns = [];
                let totalScore = 0;
                let highlightedText = text;
                
                // Reset highlights
                currentHighlights = [];
                
                // Analyze each pattern
                Object.entries(biasPatterns).forEach(([key, pattern]) => {
                    const matches = [...text.matchAll(pattern.regex)];
                    
                    matches.forEach(match => {
                        detectedPatterns.push({
                            type: key,
                            name: pattern.name,
                            text: match[0],
                            index: match.index,
                            score: pattern.score
                        });
                        totalScore += pattern.score;
                    });
                });
                
                // Update visual indicators
                updateLiveIndicator(totalScore);
                updatePatternDisplay(detectedPatterns);
                updateTextHighlighting(text, detectedPatterns);
            }
            
            // Update the live bias indicator
            function updateLiveIndicator(score, customText = null) {
                const indicator = document.getElementById('liveBiasIndicator');
                indicator.className = 'live-indicator';
                
                if (customText) {
                    indicator.textContent = customText;
                    return;
                }
                
                if (score < 30) {
                    indicator.className += ' good';
                    indicator.textContent = \`🟢 GOOD (\${Math.min(score, 100)}%)\`;
                } else if (score < 60) {
                    indicator.className += ' warning';
                    indicator.textContent = \`🟡 BIAS (\${Math.min(score, 100)}%)\`;
                } else {
                    indicator.className += ' danger';
                    indicator.textContent = \`🔴 FIX (\${Math.min(score, 100)}%)\`;
                }
            }
            
            // Update pattern count and display
            function updatePatternDisplay(patterns) {
                const patternCount = document.getElementById('patternCount');
                const patternCountText = document.getElementById('patternCountText');
                const livePatterns = document.getElementById('livePatterns');
                const patternList = document.getElementById('patternList');
                
                if (patterns.length === 0) {
                    patternCount.style.display = 'none';
                    livePatterns.style.display = 'none';
                    return;
                }
                
                // Update pattern count
                patternCount.style.display = 'block';
                patternCountText.textContent = \`\${patterns.length} pattern\${patterns.length !== 1 ? 's' : ''} detected\`;
                
                // Update pattern tags
                livePatterns.style.display = 'block';
                patternList.innerHTML = '';
                
                const uniquePatterns = [...new Set(patterns.map(p => p.type))];
                uniquePatterns.forEach(type => {
                    const pattern = patterns.find(p => p.type === type);
                    const tag = document.createElement('div');
                    tag.className = \`pattern-tag \${type}\`;
                    tag.textContent = pattern.name;
                    tag.title = \`Detected \${patterns.filter(p => p.type === type).length} instance(s)\`;
                    patternList.appendChild(tag);
                });
            }
            
            // Update text highlighting in overlay
            function updateTextHighlighting(text, patterns) {
                const highlightOverlay = document.getElementById('highlightOverlay');
                
                if (patterns.length === 0) {
                    highlightOverlay.innerHTML = '';
                    return;
                }
                
                // Sort patterns by index to avoid overlap issues
                patterns.sort((a, b) => a.index - b.index);
                
                let highlightedText = '';
                let lastIndex = 0;
                
                patterns.forEach(pattern => {
                    // Add text before the pattern
                    highlightedText += escapeHtml(text.substring(lastIndex, pattern.index));
                    
                    // Add highlighted pattern
                    highlightedText += \`<span class="bias-highlight \${pattern.type}" title="\${pattern.name}: \${pattern.text}">\`;
                    highlightedText += escapeHtml(pattern.text);
                    highlightedText += '</span>';
                    
                    lastIndex = pattern.index + pattern.text.length;
                });
                
                // Add remaining text
                highlightedText += escapeHtml(text.substring(lastIndex));
                
                highlightOverlay.innerHTML = highlightedText;
            }
            
            // Clear all highlights
            function clearHighlights() {
                const highlightOverlay = document.getElementById('highlightOverlay');
                const patternCount = document.getElementById('patternCount');
                const livePatterns = document.getElementById('livePatterns');
                
                highlightOverlay.innerHTML = '';
                patternCount.style.display = 'none';
                livePatterns.style.display = 'none';
                currentHighlights = [];
            }
            
            // Utility function to escape HTML
            function escapeHtml(text) {
                const div = document.createElement('div');
                div.textContent = text;
                return div.innerHTML;
            }
            
            function clearInput() {
                const textarea = document.getElementById('biasTextInput');
                const charCount = document.getElementById('charCount');
                const highlightOverlay = document.getElementById('highlightOverlay');
                
                textarea.value = '';
                charCount.textContent = '0 characters';
                textarea.style.height = '120px';
                highlightOverlay.style.height = '120px';
                
                // Clear real-time analysis
                clearTimeout(analysisTimeout);
                clearHighlights();
                updateLiveIndicator('ready', '🟢 READY');
                
                textarea.focus();
            }
            
            function getTextFromInput() {
                const textarea = document.getElementById('biasTextInput');
                const text = textarea.value.trim();
                if (!text) {
                    showError('Please enter some text to analyze');
                    textarea.focus();
                    return null;
                }
                return text;
            }
            
            function showError(message) {
                const resultDiv = document.getElementById('result');
                resultDiv.innerHTML = '<strong style="color: #ff6b6b;">⚠️ ' + message + '</strong>';
                resultDiv.style.display = 'block';
                setTimeout(() => {
                    resultDiv.style.display = 'none';
                }, 3000);
            }
            
            function showAnalysisResult(analysis, action) {
                const resultDiv = document.getElementById('result');
                const actionText = action === 'chat' ? 'Posted to chat!' : 'Analysis complete!';
                resultDiv.innerHTML = '<strong>✅ ' + actionText + '</strong><br><pre>' + analysis + '</pre><br><small>Copied to clipboard</small>';
                resultDiv.style.display = 'block';
            }
            
            function analyzeCurrentText() {
                const text = getTextFromInput();
                if (!text) return;
                
                const analysis = quickBiasCheck(text);
                
                showAnalysisResult(analysis, 'chat');
                
                // Copy to clipboard
                navigator.clipboard.writeText(analysis).then(() => {
                    console.log('BiasGuard analysis copied to clipboard');
                }).catch(() => {
                    console.log('Failed to copy to clipboard');
                });
            }
            
            function postToChat() {
                const text = getTextFromInput();
                if (!text) return;
                
                const analysis = quickBiasCheck(text);
                
                showAnalysisResult(analysis, 'analyze');
                
                // Copy to clipboard
                navigator.clipboard.writeText(analysis).then(() => {
                    console.log('BiasGuard analysis copied to clipboard');
                }).catch(() => {
                    console.log('Failed to copy to clipboard');
                });
            }
            
            function openDashboard() {
                vscode.postMessage({ command: 'openDashboard' });
            }
            
            function refresh() {
                vscode.postMessage({ command: 'refresh' });
            }
            
            // Initialize when page loads
            document.addEventListener('DOMContentLoaded', function() {
                initializeTextArea();
            });
            
            // Also initialize immediately in case DOM is already loaded
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', initializeTextArea);
            } else {
                initializeTextArea();
            }
        </script>
    </body>
    </html>
  `;
}

export function deactivate() {
  if (webviewPanel) {
    webviewPanel.dispose();
  }
} 