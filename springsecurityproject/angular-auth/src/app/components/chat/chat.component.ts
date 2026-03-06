
import { ChatService } from '../../services/chat.service';
import { Component, OnInit, HostListener, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { Router } from '@angular/router';

import jsPDF from 'jspdf';
import { AuthService } from '../../services/auth.service';
interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
   attachmentUrl?: string;   
  attachmentType?: string;
  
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
  uploadedPdfName: string = '';
uploadedPdfFile: File | null = null;
searchOpen: boolean = false;
searchMsg: string = '';
actionsMenuOpen = false;
isLoadingConv: boolean = !!localStorage.getItem('lastConvId');
inputFocused = false;
searchResults: number[] = [];
searchCurrentIndex: number = 0;
uploadedImageName: string = '';
uploadedImageFile: File | null = null;
attachMenuOpen: boolean = false;
showScrollBtn: boolean = false;
unreadCount: number = 0;
sidebarFilter: string = '';
private scrollListener!: () => void;
showToast: boolean = false;
toastMessage: string = '';
toastTitle: string = '';
private toastTimeout: any;
uploadedImagePreview: string = '';
private cancelStream?: () => void; // pour le bouton Stop
@ViewChild('messagesContainer') private messagesContainer!: ElementRef;
suggestions: string[] = [
  "Explique-moi un concept en informatique",
  "Quelles sont les meilleures pratiques en Java ?",
  "Comment fonctionne Spring Boot ?",
  "Qu'est-ce que le RAG en IA ?",
  "Donne-moi un exemple de code Python",
  "Explique la différence entre SQL et NoSQL"
];
// 4. NOUVELLE MÉTHODE initScrollListener :
private initScrollListener(): void {
  setTimeout(() => {
    const container = this.messagesContainer?.nativeElement;
    if (!container) return;

    this.scrollListener = () => {
      const threshold = 120;
      const distFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
      this.showScrollBtn = distFromBottom > threshold;

      // Reset badge si on est en bas
      if (distFromBottom < threshold) {
        this.unreadCount = 0;
      }
    };

    container.addEventListener('scroll', this.scrollListener, { passive: true });
  }, 500);
}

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
  constructor(private chatService: ChatService, private authService: AuthService,
  private router: Router) {}
  ngAfterViewChecked() {
  if (this.shouldScroll) {
    this.scrollToBottom();
    this.shouldScroll = false;
  }
}
// Remplacez scrollToBottom()
scrollToBottom(): void {
  try {
    const container = this.messagesContainer.nativeElement;
    container.scrollTop = container.scrollHeight; // ← instant, pas smooth
    this.showScrollBtn = false;
    this.unreadCount = 0;
  } catch (e) {}
}
getTotalMessages(): number {
  return this.conversations.reduce((acc, c) => acc + (c.messages?.length || 0), 0);
}
getWeekConvs(): Conversation[] {
  const today = new Date();
  const weekAgo = new Date(today);
  weekAgo.setDate(today.getDate() - 7);
  return this.getFilteredConvs().filter(c => {
    const d = new Date(c.date);
    return d.toDateString() !== today.toDateString() && d >= weekAgo;
  });
}

getOlderConvs(): Conversation[] {
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  return this.getFilteredConvs().filter(c => new Date(c.date) < weekAgo);
}
private getFilteredConvs(): Conversation[] {
  if (!this.sidebarFilter.trim()) return this.conversations;
  const q = this.sidebarFilter.toLowerCase();
  return this.conversations.filter(c => c.title.toLowerCase().includes(q));
}

getTodayConvs(): Conversation[] {
  const today = new Date();
  return this.getFilteredConvs().filter(c => {
    const d = new Date(c.date);
    return d.toDateString() === today.toDateString();
  });
}
toggleSearch(): void {
  this.searchOpen = !this.searchOpen;
  if (!this.searchOpen) {
    this.searchMsg = '';
    this.searchResults = [];
  } else {
    setTimeout(() => document.getElementById('msg-search-input')?.focus(), 100);
  }
}
useSuggestion(suggestion: string): void {
  this.question = suggestion;
  this.sendMessage();
}
onImageUpload(event: Event): void {
  const input = event.target as HTMLInputElement;
  if (!input.files?.length) return;
  const file = input.files[0];
  this.uploadedImageFile = file;
  this.uploadedImageName = file.name;

  // ✅ Preview compressée (max 400px pour l'affichage)
  this.compressImage(file, 400, 0.6).then(compressed => {
    const reader = new FileReader();
    reader.onload = (e) => {
      this.uploadedImagePreview = e.target?.result as string;
    };
    reader.readAsDataURL(compressed);
  });

  input.value = '';
}

removeImage(): void {
  this.uploadedImageFile = null;
  this.uploadedImageName = '';
  this.uploadedImagePreview = '';
}
searchInMessages(): void {
  if (!this.searchMsg.trim()) {
    this.searchResults = [];
    return;
  }
  const q = this.searchMsg.toLowerCase();
  this.searchResults = this.messages
    .map((m, i) => m.content.toLowerCase().includes(q) ? i : -1)
    .filter(i => i !== -1);
  this.searchCurrentIndex = 0;
  this.scrollToResult();
}

scrollToResult(): void {
  if (this.searchResults.length === 0) return;
  const idx = this.searchResults[this.searchCurrentIndex];
  const el = document.querySelectorAll('.message')[idx];
  el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

nextResult(): void {
  if (this.searchResults.length === 0) return;
  this.searchCurrentIndex = (this.searchCurrentIndex + 1) % this.searchResults.length;
  this.scrollToResult();
}

prevResult(): void {
  if (this.searchResults.length === 0) return;
  this.searchCurrentIndex = (this.searchCurrentIndex - 1 + this.searchResults.length) % this.searchResults.length;
  this.scrollToResult();
}

isHighlighted(index: number): boolean {
  return this.searchResults.indexOf(index) !== -1;
}
isCurrentResult(index: number): boolean {
  return this.searchResults[this.searchCurrentIndex] === index;
}
logout() {
  this.authService.logout();
  this.router.navigate(['/sign-in']);
}
onPdfUpload(event: Event): void {
  const input = event.target as HTMLInputElement;
  if (!input.files?.length) return;
  
  const file = input.files[0];
  this.uploadedPdfFile = file;
  this.uploadedPdfName = file.name;
  // Reset input pour permettre re-upload du même fichier
  input.value = '';
}

removePdf(): void {
  this.uploadedPdfFile = null;
  this.uploadedPdfName = '';
}
@HostListener('document:click', ['$event'])
onDocumentClick(e: MouseEvent) {
  const el = (e.target as HTMLElement).closest('.actions-dropdown');
  if (!el) this.actionsMenuOpen = false;
  
  const attachEl = (e.target as HTMLElement).closest('.attach-dropdown');
  if (!attachEl) this.attachMenuOpen = false;
}

  sendMessage() {
  if (!this.question.trim() && !this.uploadedPdfFile && !this.uploadedImageFile) return;
  if (!this.currentConvId) {
    this.currentConvId = Date.now().toString();
  }
  localStorage.setItem('lastConvId', this.currentConvId);

  // ✅ Si image attachée

if (this.uploadedImageFile) {
  const originalFile = this.uploadedImageFile;
  const preview = this.uploadedImagePreview;
  const q = this.question.trim() || '';

  this.uploadedImageFile = null;
  this.uploadedImageName = '';
  this.uploadedImagePreview = '';
  this.question = '';
  this.isLoading = true;

  this.messages.push({
    role: 'user',
    content: `<img src="${preview}" class="msg-image-preview" alt="image"/>${q ? '<br>' + q : ''}`,
    timestamp: new Date(),
    attachmentType: 'image'
  });
  this.shouldScroll = true;

  // ✅ Compresse avant upload
  this.compressImage(originalFile, 800, 0.7).then(compressedFile => {
    this.chatService.analyzeImage(compressedFile, q, this.currentConvId).subscribe({
      next: (response) => {
        this.messages.push({ role: 'assistant', content: response, timestamp: new Date() });
        this.isLoading = false;
        if (this.showScrollBtn) this.unreadCount++;
        else this.shouldScroll = true;
        this.saveConversation();
            this.sendBrowserNotification(
      '🤖 Aura a répondu',
      response.replace(/<[^>]*>/g, '').substring(0, 80) + '...'
    );

      },
      error: () => {
        this.messages.push({ role: 'assistant', content: '❌ Erreur analyse image.', timestamp: new Date() });
        this.isLoading = false;
      }
    });
  });
  return;
}

  // ✅ Si PDF attaché
 // ── Remplacez le CAS PDF dans sendMessage() ──
// ✅ REMPLACEZ le cas PDF dans sendMessage() — chat.component.ts

if (this.uploadedPdfFile) {
  const file = this.uploadedPdfFile;
  const fileName = this.uploadedPdfName;
  const q = this.question.trim(); // question texte (peut être vide)

  this.uploadedPdfFile = null;
  this.uploadedPdfName = '';
  this.question = '';
  this.isLoading = true;

  // Affiche immédiatement le message en attendant la réponse
  this.messages.push({
    role: 'user',
    content: `📎 ${fileName}${q ? ' — ' + q : ''}`,
    timestamp: new Date(),
    attachmentType: 'pdf'
  });
  this.shouldScroll = true;
  const msgIndex = this.messages.length - 1;

  // ✅ Passe conversationId et question au service — backend sauvegarde en DB
  this.chatService.uploadPdf(file, this.currentConvId, q).subscribe({
    next: (pdfUrl) => {
      // Met à jour le message avec le vrai lien cliquable
      const fullUrl = this.chatService.getFileUrl(pdfUrl);
      const rawName = pdfUrl.split('/').pop() || fileName;
      const displayName = rawName.replace(/^\d+_/, '');

      this.messages[msgIndex] = {
        ...this.messages[msgIndex],
        attachmentUrl: pdfUrl,
        attachmentType: 'pdf',
        content: `📎 <a href="${fullUrl}" target="_blank" class="pdf-link">${displayName}</a>${q ? ' — ' + q : ''}`
      };

      // Appel IA pour réponse sur le PDF
      const prompt = q || "Le PDF vient d'être chargé, confirme sa réception en une phrase.";
this.chatService.chatRagPdf(prompt, this.currentConvId).subscribe({
        next: (response) => {
          this.messages.push({ role: 'assistant', content: response, timestamp: new Date() });
          this.isLoading = false;
          this.shouldScroll = true;
          this.saveConversation();
          this.sendBrowserNotification('🤖 Aura a répondu',
            response.replace(/<[^>]*>/g, '').substring(0, 80) + '...');
        },
        error: () => {
          this.messages.push({ role: 'assistant', content: '❌ Erreur serveur.', timestamp: new Date() });
          this.isLoading = false;
        }
      });
    },
    error: () => {
      this.messages.push({ role: 'assistant', content: '❌ Erreur chargement PDF.', timestamp: new Date() });
      this.isLoading = false;
    }
  });
  return;
}

  // ✅ Message normal sans PDF
  this.messages.push({ role: 'user', content: this.question, timestamp: new Date() });
  this.shouldScroll = true;
  const q = this.question;
  this.question = '';
  this.isLoading = true;

  const call$ = this.chatService.autoChat(q, this.currentConvId);
  this.chatSubscription = call$.subscribe({
    next: (response) => {
      this.messages.push({ role: 'assistant', content: response, timestamp: new Date() });
      this.isLoading = false;
      this.saveConversation();
          this.sendBrowserNotification(
      '🤖 Aura a répondu',
      response.replace(/<[^>]*>/g, '').substring(0, 80) + '...'
    );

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
// Vider l'historique
clearHistory() {
  if (this.currentConvId) {
    this.chatService.deleteConversation(this.currentConvId).subscribe();
    this.conversations = this.conversations.filter(c => c.id !== this.currentConvId);
    this.currentConvId = '';
  }
  this.messages = [];
}
 
private compressImage(file: File, maxWidth: number = 800, quality: number = 0.7): Promise<File> {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      // Calcule les nouvelles dimensions
      let width = img.width;
      let height = img.height;

      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }

      canvas.width = width;
      canvas.height = height;
      ctx.drawImage(img, 0, 0, width, height);

      URL.revokeObjectURL(url);

      canvas.toBlob((blob) => {
        if (!blob) { resolve(file); return; }
        const compressed = new File([blob], file.name, {
          type: 'image/jpeg',
          lastModified: Date.now()
        });
        console.log(`🖼️ Compression: ${(file.size/1024).toFixed(0)}KB → ${(compressed.size/1024).toFixed(0)}KB`);
        resolve(compressed);
      }, 'image/jpeg', quality);
    };

    img.onerror = () => resolve(file); // fallback si erreur
    img.src = url;
  });
}
  stopChat() {
    this.isLoading = false;
    if (this.chatSubscription) this.chatSubscription.unsubscribe();
    this.messages.push({ role: 'assistant', content: 'Chat stopped.', timestamp: new Date() });
  }
parseMarkdown(text: string): string {
  if (!text) return '';
  
  // ✅ Contenu déjà HTML complet → ne pas retraiter
  if (text.includes('class="msg-image-preview"') || 
      text.includes('class="pdf-link"')) {
    return text;
  }

  let html = text;

  // ✅ Titres ### et ##
  html = html.replace(/^### (.+)$/gm, '<h4>$1</h4>');
  html = html.replace(/^## (.+)$/gm, '<h3>$1</h3>');

  // ✅ Gras et italique
  html = html.replace(/\*\*\*(.+?)\*\*\*/g, '<b><i>$1</i></b>');
  html = html.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  html = html.replace(/\*(.+?)\*/g, '<i>$1</i>');

  // ✅ Code inline
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

  // ✅ Liens markdown [texte](url) — AVANT la conversion URLs brutes
  html = html.replace(
    /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g,
    '<a href="$2" target="_blank" class="news-link">$1</a>'
  );

// ✅ URLs brutes — masque les longues URLs derrière "🔗 Voir l'article"
html = html.replace(/(?<!href=")(https?:\/\/[^\s<"]+)/g, function(url) {
  let cleanUrl = url.replace(/[),.;!?]+$/, '');
  const display = cleanUrl.length > 60 ? "🔗 Voir l'article" : cleanUrl;
  return `<a href="${cleanUrl}" target="_blank" class="news-link">${display}</a>`;
});

  // ✅ Listes numérotées 1. 2. 3.
  html = html.replace(/^\d+\.\s+(.+)$/gm, '<li class="num">$1</li>');

  // ✅ Listes à puces
  html = html.replace(/^[•\-\*]\s+(.+)$/gm, '<li>$1</li>');

  // ✅ Wrap listes
  html = html.replace(/(<li class="num">.*<\/li>\n?)+/g, (m) => `<ol>${m}</ol>`);
  html = html.replace(/(<li>.*<\/li>\n?)+/g, (m) => `<ul>${m}</ul>`);

  // ✅ Sauts de ligne
  html = html.replace(/\n/g, '<br>');

  return html;
}
  onEnter(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }


  // Générer un titre depuis le premier message
private generateTitle(msg: string): void {
  this.chatService.generateTitle(msg).subscribe({
    next: (title) => {
      const conv = this.conversations.find(c => c.id === this.currentConvId);
      if (conv) {
        conv.title = title; // juste mettre à jour en mémoire
      }
    },
    error: () => {
      const conv = this.conversations.find(c => c.id === this.currentConvId);
      if (conv) conv.title = msg.length > 35 ? msg.substring(0, 35) + '...' : msg;
    }
  });
}

// Sauvegarder la conversation courante
// Sauvegarder la conversation — plus besoin de localStorage
saveConversation() {
  if (this.messages.length === 0) return;
  const existing = this.conversations.find(c => c.id === this.currentConvId);
  if (existing) {
    existing.messages = [...this.messages];
  } else {
    this.conversations.unshift({
      id: this.currentConvId,
      title: '⏳ Génération du titre...',
      messages: [...this.messages],
      date: new Date()
    });

    // ✅ Trouve le premier message texte propre (pas HTML)
    const firstTextMessage = this.messages.find(m => m.role === 'user');
    let titleSource = '';

    if (firstTextMessage) {
      // Retire tout HTML et URLs pour garder seulement le texte
      titleSource = firstTextMessage.content
        .replace(/<[^>]*>/g, '')           // retire balises HTML
        .replace(/https?:\/\/\S+/g, '')    // retire URLs
        .replace(/📎|🖼️/g, '')            // retire emojis fichiers
        .replace(/^\s*[-—]\s*/, '')        // retire tirets
        .trim();
    }

    // Si le contenu est vide (image sans texte), utilise un titre par défaut
    if (!titleSource) {
      if (firstTextMessage?.attachmentType === 'image') {
        titleSource = 'Analyse image';
      } else if (firstTextMessage?.attachmentType === 'pdf') {
        // Utilise le nom du fichier PDF si disponible
        const pdfName = firstTextMessage?.attachmentUrl?.split('/').pop() || 'Document PDF';
        titleSource = pdfName.replace(/^\d+_/, '');
      } else {
        titleSource = 'Nouvelle conversation';
      }
    }

    this.generateTitle(titleSource);
  }
}

// ── Remplacez loadConversation() ──
loadConversation(conv: any) {
   this.isLoadingConv = true; 
  if (this.chatSubscription) this.chatSubscription.unsubscribe();
   this.isLoading = false;
  this.currentConvId = conv.id;
  this.sidebarOpen = false;
    this.showScrollBtn = false;  // ← AJOUT
  this.unreadCount = 0;
localStorage.setItem('lastConvId', conv.id);
  this.chatService.getMessages(conv.id).subscribe({
    next: (messages) => {
      this.messages = messages.map((m: any) => {
        let content = m.content || '';

        // ✅ IMAGE — reconstruit uniquement depuis attachmentUrl
        if (m.attachmentType === 'image' && m.attachmentUrl) {
          const fullUrl = this.chatService.getFileUrl(m.attachmentUrl);
          // Caption = uniquement le texte brut de la question, rien d'autre
          const caption = (m.content || '')
            .replace(/<[^>]*>/g, '')
            .replace(/https?:\/\/\S+/g, '')
            .replace(/^🖼️\s*/, '')
            .trim();
          // ✅ HTML propre avec vrai src
          content = `<img src="${fullUrl}" class="msg-image-preview" alt="image"/>`
                  + (caption ? `<br><span>${caption}</span>` : '');
        }

       else if (m.attachmentType === 'pdf' && m.attachmentUrl) {
  const fullUrl = this.chatService.getFileUrl(m.attachmentUrl);
  
  // ✅ Retire le timestamp "1234567890_" pour afficher le vrai nom
  const rawFilename = m.attachmentUrl.split('/').pop() || 'document.pdf';
  const filename = rawFilename.replace(/^\d+_/, ''); // retire "timestamp_"
  
  const caption = (m.content || '')
    .replace(/<[^>]*>/g, '')
    .replace(/^📎\s*/, '')
    .trim();
  content = `📎 <a href="${fullUrl}" target="_blank" class="pdf-link">${filename}</a>`
          + (caption ? ` — ${caption}` : '');
}

        return {
          role: m.role as 'user' | 'assistant',
          content,
          timestamp: new Date(m.timestamp),
          attachmentUrl: m.attachmentUrl || null,
          attachmentType: m.attachmentType || null
        };
      });

    this.isLoadingConv = false; // ← fin chargement
      this.isLoading = false;
      this.shouldScroll = true;
    },
    error: () => {
      this.messages = [...conv.messages];
      this.isLoading = false;
    }
  });
}
// Supprimer une conversation
// Supprimer une conversation
deleteConversation(id: string, event: Event) {
  event.stopPropagation();
  // Supprimer côté backend
  this.chatService.deleteConversation(id).subscribe();
  // Supprimer côté frontend
  this.conversations = this.conversations.filter(c => c.id !== id);
  if (this.currentConvId === id) {
    this.messages = [];
    this.currentConvId = '';
  }
}

// Nouvelle conversation
// Nouvelle conversation
newConversation() {
  if (this.chatSubscription) this.chatSubscription.unsubscribe();
  this.isLoading = false;
  this.messages = [];
  this.currentConvId = '';
  this.sidebarOpen = false;
    this.showScrollBtn = false;  // ← AJOUT
  this.unreadCount = 0;
   localStorage.removeItem('lastConvId');
  // ✅ false = juste recharger la liste sans charger une conversation
  this.loadConversationsFromBackend(false);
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

  // ✅ Fonction pour retirer les emojis et caractères non supportés
  const cleanForPdf = (text: string): string => {
    return text
      .replace(/<[^>]*>/g, '')           // retire HTML
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/[\u{1F000}-\u{1FFFF}]/gu, '')   // emojis
      .replace(/[\u{2600}-\u{27BF}]/gu, '')      // symboles
      .replace(/[\u{1F300}-\u{1F9FF}]/gu, '')    // emojis supplémentaires
      .replace(/[^\x00-\x7F\u00C0-\u024F]/g, '') // garde Latin + accents
      .replace(/\*\*/g, '')              // retire ** du markdown
      .replace(/^\s*[-•]\s*/gm, '- ')   // normalise les puces
      .trim();
  };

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

  doc.setDrawColor(200, 200, 200);
  doc.line(margin, y, 195, y);
  y += 8;

  this.messages.forEach((m) => {
    if (y > pageHeight - 30) { doc.addPage(); y = 15; }

    // Rôle + heure
    doc.setFontSize(11);
    doc.setTextColor(
      m.role === 'user' ? 108 : 74,
      m.role === 'user' ? 99 : 222,
      m.role === 'user' ? 255 : 128
    );
    doc.setFont('helvetica', 'bold');
    const role = m.role === 'user' ? 'Vous' : 'Aura';
    const time = new Date(m.timestamp).toLocaleTimeString();
    doc.text(`${role}  •  ${time}`, margin, y);
    y += 7;

    // Contenu nettoyé
    const cleanContent = cleanForPdf(m.content);

    doc.setFontSize(10);
    doc.setTextColor(50, 50, 50);
    doc.setFont('helvetica', 'normal');

    const lines = doc.splitTextToSize(cleanContent, maxWidth);
    lines.forEach((line: string) => {
      if (y > pageHeight - 20) { doc.addPage(); y = 15; }
      doc.text(line, margin, y);
      y += 6;
    });

    y += 6;
    doc.setDrawColor(230, 230, 230);
    doc.line(margin, y, 195, y);
    y += 8;
  });

  doc.save(`aura-${Date.now()}.pdf`);
}
// Charger les conversations depuis le backend
loadConversationsFromBackend(loadLastConv: boolean = true) {
  this.chatService.getConversations().subscribe({
    next: (data) => {
      this.conversations = data.map((c: any) => ({
        id: c.id,
        title: c.title || 'Conversation',
        messages: [],
        date: new Date(c.createdAt || c.lastMessageAt)
      }));

      if (loadLastConv && this.conversations.length > 0) {
        const savedId = localStorage.getItem('lastConvId');
        const convToLoad = savedId
          ? this.conversations.find(c => c.id === savedId) || this.conversations[0]
          : this.conversations[0];
        this.loadConversation(convToLoad);
      } else {
        this.isLoading = false; // ← stoppe le loader si pas de conv à charger
      }
    },
    error: () => {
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
    }
  });
}


ngOnInit() {
  
  
  const savedId = localStorage.getItem('lastConvId');
  
  if (savedId) {
    // ✅ Charge les messages directement, EN PARALLÈLE avec la liste
   this.isLoadingConv = true;
    this.currentConvId = savedId;
    
    this.chatService.getMessages(savedId).subscribe({
      next: (messages) => {
        this.messages = messages.map((m: any) => {
          let content = m.content || '';
          if (m.attachmentType === 'image' && m.attachmentUrl) {
            const fullUrl = this.chatService.getFileUrl(m.attachmentUrl);
            const caption = (m.content || '').replace(/<[^>]*>/g, '').replace(/https?:\/\/\S+/g, '').replace(/^🖼️\s*/, '').trim();
            content = `<img src="${fullUrl}" class="msg-image-preview" alt="image"/>` + (caption ? `<br><span>${caption}</span>` : '');
          } else if (m.attachmentType === 'pdf' && m.attachmentUrl) {
            const fullUrl = this.chatService.getFileUrl(m.attachmentUrl);
            const rawFilename = m.attachmentUrl.split('/').pop() || 'document.pdf';
            const filename = rawFilename.replace(/^\d+_/, '');
            const caption = (m.content || '').replace(/<[^>]*>/g, '').replace(/^📎\s*/, '').trim();
            content = `📎 <a href="${fullUrl}" target="_blank" class="pdf-link">${filename}</a>` + (caption ? ` — ${caption}` : '');
          }
          return {
            role: m.role as 'user' | 'assistant',
            content,
            timestamp: new Date(m.timestamp),
            attachmentUrl: m.attachmentUrl || null,
            attachmentType: m.attachmentType || null
          };
        });
       this.isLoadingConv = false; 
        this.shouldScroll = true;
        this.isLoadingConv = false;
this.isLoading = false;

setTimeout(() => {
  const container = this.messagesContainer?.nativeElement;
  if (container) {
    container.scrollTop = container.scrollHeight; // ← direct, instantané
  }
}, 100);
      },
      error: () => { this.isLoadingConv = false; }
    });
  }
  
  // ✅ Charge la liste en parallèle (pour la sidebar)
  this.loadConversationsFromBackend(false); // false = ne recharge pas les messages
  this.initScrollListener();
}
private sendBrowserNotification(title: string, body: string): void {
  console.log('🔔 sendBrowserNotification appelé', title); // ← vérifiez ici
  this.toastTitle = title;
  this.toastMessage = body.replace(/<[^>]*>/g, '').substring(0, 100);
  this.showToast = true;
  console.log('🔔 showToast =', this.showToast); // ← vérifiez ici
  
  if (this.toastTimeout) clearTimeout(this.toastTimeout);
  this.toastTimeout = setTimeout(() => {
    this.showToast = false;
  }, 4000);
}
dismissToast(): void {
  this.showToast = false;
  this.scrollToBottom();
}
}