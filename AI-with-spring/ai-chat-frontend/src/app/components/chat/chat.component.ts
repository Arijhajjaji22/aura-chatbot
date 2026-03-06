
import { ChatService } from '../../services/chat.service';
import { Component, OnInit, HostListener, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';

import jsPDF from 'jspdf';
interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}
interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  date: Date;
}
@Component({
  selector: 'app-chat',
  templateUrl: './chat.component.html',
  styleUrls: ['./chat.component.css']
})

export class ChatComponent  implements OnInit , AfterViewChecked {

  messages: Message[] = [];
  question: string = '';
  isLoading: boolean = false;
  mode: 'chat' | 'pdf' | 'api' = 'chat';
  conversations: Conversation[] = [];
  modeDropdownOpen: boolean = false;
currentConvId: string = '';
sidebarOpen: boolean = false;
  private chatSubscription: any;
@ViewChild('messagesContainer') private messagesContainer!: ElementRef;
suggestions: string[] = [
  "Explique-moi un concept en informatique",
  "Quelles sont les meilleures pratiques en Java ?",
  "Comment fonctionne Spring Boot ?",
  "Qu'est-ce que le RAG en IA ?",
  "Donne-moi un exemple de code Python",
  "Explique la différence entre SQL et NoSQL"
];
private shouldScroll = false;
modeOptions = [
  {
    value: 'chat',
    icon: '💬',
    label: 'Chat classique',
    shortLabel: 'Chat',
    desc: 'Conversation générale avec Aura'
  },
  {
    value: 'pdf',
    icon: '📄',
    label: 'RAG — PDF TechSoft',
    shortLabel: 'PDF',
    desc: 'Interroge la documentation interne'
  },
  {
    value: 'api',
    icon: '🌐',
    label: 'RAG — API JSONPlaceholder',
    shortLabel: 'API',
    desc: 'Données en temps réel via API'
  }
];
  constructor(private chatService: ChatService) {}
  ngAfterViewChecked() {
  if (this.shouldScroll) {
    this.scrollToBottom();
    this.shouldScroll = false;
  }
}
private scrollToBottom() {
  try {
    this.messagesContainer.nativeElement.scrollTop =
      this.messagesContainer.nativeElement.scrollHeight;
  } catch (e) {}
}
getSelectedMode() {
  return this.modeOptions.find(m => m.value === this.mode) || this.modeOptions[0];
}
useSuggestion(suggestion: string): void {
  this.question = suggestion;
  this.sendMessage();
}
selectMode(value: string) {
  this.mode = value as 'chat' | 'pdf' | 'api';
}
@HostListener('document:click', ['$event'])
onDocumentClick(event: MouseEvent) {
  const target = event.target as HTMLElement;
  if (!target.closest('.mode-dropdown')) {
    this.modeDropdownOpen = false;
  }}

  sendMessage() {
    if (!this.question.trim()) return;
     if (!this.currentConvId) {
    this.currentConvId = Date.now().toString();
  }

    this.messages.push({
      role: 'user',
      content: this.question,
      
      timestamp: new Date()
    });
this.shouldScroll = true; 
    const q = this.question;
    this.question = '';
    this.isLoading = true;

    const call$ = this.mode === 'pdf'
      ? this.chatService.chatRagPdf(q, this.currentConvId)
      : this.mode === 'api'
      ? this.chatService.chatRagApi(q, this.currentConvId)
      : this.chatService.chat(q, this.currentConvId);

    this.chatSubscription = call$.subscribe({
      next: (response) => {
        this.messages.push({ role: 'assistant', content: response, timestamp: new Date() });
        this.isLoading = false;
        this.saveConversation();
      },
      error: () => {
        this.messages.push({ role: 'assistant', content: 'Erreur : impossible de contacter le serveur.', timestamp: new Date() });
        this.isLoading = false;
      }
    });
  }
isDark: boolean = true;

toggleTheme() {
  this.isDark = !this.isDark;
}
copyMessage(content: string) {
  navigator.clipboard.writeText(content).then(() => {
    this.copiedIndex = this.messages.findIndex(m => m.content === content);
    setTimeout(() => this.copiedIndex = -1, 2000);
  });
}
ratings: { [index: number]: 'up' | 'down' | null } = {};

rate(index: number, value: 'up' | 'down') {
  if (this.ratings[index] === value) {
    this.ratings[index] = null; // toggle off
  } else {
    this.ratings[index] = value;
  }
}
copiedIndex: number = -1;
 clearHistory() {
  if (this.currentConvId) {
    this.chatService.deleteMessages(this.currentConvId).subscribe();
    this.conversations = this.conversations.filter(c => c.id !== this.currentConvId);
    localStorage.setItem('conversations', JSON.stringify(this.conversations));
    this.currentConvId = '';
  }
  this.messages = [];
}
  

  stopChat() {
    this.isLoading = false;
    if (this.chatSubscription) this.chatSubscription.unsubscribe();
    this.messages.push({ role: 'assistant', content: 'Chat stopped.', timestamp: new Date() });
  }
parseMarkdown(text: string): string {
  if (!text) return '';
  let html = text;

  // Gras et italique
  html = html.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>');
  html = html.replace(/\*(.*?)\*/g, '<i>$1</i>');

  // Liens Markdown
  html = html.replace(/\[([^\]]+)\]\((https?:\/\/[^\)]+)\)/g, '<a href="$2" target="_blank">$1</a>');

  // URLs brutes
html = html.replace(/((https?:\/\/|www\.)[^\s<]+)/g, function(url) {
  // Retirer ponctuation finale comme ), ., , etc.
  let cleanUrl = url.replace(/[),.;!?]+$/, '');
  let href = cleanUrl.startsWith('http') ? cleanUrl : 'http://' + cleanUrl;
  return `<a href="${href}" target="_blank">${cleanUrl}</a>`;
});


  // Listes
  html = html.replace(/^\s*[\*\-]\s+(.*)$/gm, '<li>$1</li>');
  if (html.includes('<li>')) html = '<ul>' + html + '</ul>';

  html = html.replace(/\n/g, '<br>');
  return html;
}

  onEnter(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  getModeLabel(): string {
    return this.modeOptions.find(m => m.value === this.mode)?.label || '';
  }
  // Générer un titre depuis le premier message
private generateTitle(msg: string): string {
  return msg.length > 35 ? msg.substring(0, 35) + '...' : msg;
}

// Sauvegarder la conversation courante
saveConversation() {
  if (this.messages.length === 0) return;
  const existing = this.conversations.find(c => c.id === this.currentConvId);
  if (existing) {
    existing.messages = [...this.messages];
  } else {
    // ✅ Ne PAS réassigner currentConvId, il est déjà créé dans sendMessage()
    this.conversations.unshift({
      id: this.currentConvId,
      title: this.generateTitle(this.messages[0].content),
      messages: [...this.messages],
      date: new Date()
    });
  }
  localStorage.setItem('conversations', JSON.stringify(this.conversations));
}

loadConversation(conv: Conversation) {
  // Annule la requête en cours
  if (this.chatSubscription) this.chatSubscription.unsubscribe();
  this.isLoading = false;
  
  this.messages = [...conv.messages];
  this.currentConvId = conv.id;
  this.sidebarOpen = false;
  this.shouldScroll = true;
}

// Supprimer une conversation
deleteConversation(id: string, event: Event) {
  event.stopPropagation();
  this.chatService.deleteMessages(id).subscribe();
  this.conversations = this.conversations.filter(c => c.id !== id);
  localStorage.setItem('conversations', JSON.stringify(this.conversations));
  if (this.currentConvId === id) {
    this.messages = [];
    this.currentConvId = '';
  }
}

// Nouvelle conversation
newConversation() {
  if (this.chatSubscription) this.chatSubscription.unsubscribe();
  this.isLoading = false;
  this.messages = [];
  this.currentConvId = '';  // ✅ reset l'ID
  this.sidebarOpen = false;
  // ❌ Supprime saveConversation() ici — elle recharge l'ancienne conv
}
// Export TXT
exportTxt() {
  const text = this.messages
    .map(m => `[${m.role.toUpperCase()}] ${m.timestamp.toLocaleTimeString()}\n${m.content}`)
    .join('\n\n---\n\n');
  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `chat-${Date.now()}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

// Export PDF via print
exportPdf() {
  const doc = new jsPDF();
  
  let y = 15;
  const pageHeight = doc.internal.pageSize.height;
  const margin = 15;
  const maxWidth = 180;

  // Titre
  doc.setFontSize(18);
  doc.setTextColor(108, 99, 255);
  doc.text('Chat Export - Aura', margin, y);
  y += 10;

  // Date
  doc.setFontSize(10);
  doc.setTextColor(150, 150, 150);
  doc.text(new Date().toLocaleString(), margin, y);
  y += 10;

  // Ligne séparatrice
  doc.setDrawColor(200, 200, 200);
  doc.line(margin, y, 195, y);
  y += 8;

  this.messages.forEach((m) => {
    // Nouvelle page si nécessaire
    if (y > pageHeight - 30) {
      doc.addPage();
      y = 15;
    }

    // Rôle + heure
    doc.setFontSize(11);
    doc.setTextColor(m.role === 'user' ? 108 : 74, m.role === 'user' ? 99 : 222, m.role === 'user' ? 255 : 128);
    doc.setFont('helvetica', 'bold');
    const role = m.role === 'user' ? 'Vous' : 'Aura';
    const time = m.timestamp.toLocaleTimeString();
    doc.text(`${role}  •  ${time}`, margin, y);
    y += 7;

    // Contenu (texte propre sans HTML)
    const cleanContent = m.content
      .replace(/<[^>]*>/g, '')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>');

    doc.setFontSize(10);
    doc.setTextColor(50, 50, 50);
    doc.setFont('helvetica', 'normal');

    const lines = doc.splitTextToSize(cleanContent, maxWidth);
    lines.forEach((line: string) => {
      if (y > pageHeight - 20) {
        doc.addPage();
        y = 15;
      }
      doc.text(line, margin, y);
      y += 6;
    });

    y += 6;

    // Séparateur
    doc.setDrawColor(230, 230, 230);
    doc.line(margin, y, 195, y);
    y += 8;
  });

  doc.save(`aura-${Date.now()}.pdf`);
}

ngOnInit() {
  const saved = localStorage.getItem('conversations');
  if (saved) {
    this.conversations = JSON.parse(saved).map((c: any) => ({
      ...c,
      date: new Date(c.date),
      messages: c.messages.map((m: any) => ({
        ...m,
        timestamp: new Date(m.timestamp)
      }))
    }));
  }
  // ❌ Ne charge PAS automatiquement la dernière conversation
  // L'utilisateur choisit depuis la sidebar
  this.messages = [];
  this.currentConvId = '';
}
}