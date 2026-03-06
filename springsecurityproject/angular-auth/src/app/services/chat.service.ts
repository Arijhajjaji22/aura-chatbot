import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';


@Injectable({
  providedIn: 'root'
})
export class ChatService {

  private apiUrl = environment.geminiUrl;           // ← utilise environment
  private baseUrl = window.location.origin; // ← pour reconstruire les URLs fichiers

  constructor(private http: HttpClient, private authService: AuthService) {}

  private getHeaders(): HttpHeaders {
    const token = this.authService.getAccessToken();
    return new HttpHeaders({
      'Content-Type': 'text/plain',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    });
  }

  private getJsonHeaders(): HttpHeaders {
    const token = this.authService.getAccessToken();
    return new HttpHeaders({
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    });
  }

  // Construit l'URL complète d'un fichier stocké
  getFileUrl(relativePath: string): string {
    if (!relativePath) return '';
    if (relativePath.startsWith('http')) return relativePath;
    return `${this.baseUrl}${relativePath}`;
  }

  autoChat(question: string, conversationId: string): Observable<string> {
    return this.http.post(
      `${this.apiUrl}/auto?conversationId=${conversationId}`,
      question,
      { headers: this.getHeaders(), responseType: 'text' }
    );
  }

  chat(question: string, conversationId: string): Observable<string> {
    return this.http.post(
      `${this.apiUrl}/chat?conversationId=${conversationId}`,
      question,
      { headers: this.getHeaders(), responseType: 'text' }
    );
  }

  chatRagPdf(question: string, conversationId: string): Observable<string> {
    return this.http.post(
      `${this.apiUrl}/rag/pdf?conversationId=${conversationId}`,
      question,
      { headers: this.getHeaders(), responseType: 'text' }
    );
  }

  // ✅ analyzeImage — retourne maintenant la réponse IA
  // L'URL de l'image est gérée côté backend (sauvegardée en BDD)
  analyzeImage(file: File, question: string, conversationId: string): Observable<string> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('question', question);
    formData.append('conversationId', conversationId);
    const token = this.authService.getAccessToken();
    return this.http.post(
      `${this.apiUrl}/analyze-image`,
      formData,
      {
        headers: new HttpHeaders({ ...(token ? { 'Authorization': `Bearer ${token}` } : {}) }),
        responseType: 'text'
      }
    );
  }

uploadPdf(file: File, conversationId: string, question: string = ''): Observable<string> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('conversationId', conversationId);
  formData.append('question', question);
  
  const token = this.authService.getAccessToken(); // ← correct
  return this.http.post(
    `${this.apiUrl}/upload-pdf`,                   // ← sans /api/ comme les autres méthodes
    formData,
    {
      headers: new HttpHeaders({ ...(token ? { 'Authorization': `Bearer ${token}` } : {}) }),
      responseType: 'text'
    }
  );
}

  chatRagApi(question: string, conversationId: string): Observable<string> {
    return this.http.post(
      `${this.apiUrl}/rag/api?conversationId=${conversationId}`,
      question,
      { headers: this.getHeaders(), responseType: 'text' }
    );
  }

  getMessages(conversationId: string): Observable<any[]> {
    return this.http.get<any[]>(
      `${this.apiUrl}/messages/${conversationId}`,
      { headers: this.getJsonHeaders() }
    );
  }

  getConversations(): Observable<any[]> {
    return this.http.get<any[]>(
      `${this.apiUrl}/conversations`,
      { headers: this.getJsonHeaders() }
    );
  }

  deleteConversation(conversationId: string): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/conversations/${conversationId}`,
      { headers: this.getJsonHeaders() }
    );
  }

  deleteMessages(conversationId: string): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/messages/${conversationId}`,
      { headers: this.getHeaders() }
    );
  }

  generateTitle(message: string): Observable<string> {
    return this.http.post(
      `${this.apiUrl}/title`,
      message,
      { headers: new HttpHeaders({ 'Content-Type': 'text/plain' }), responseType: 'text' }
    );
  }

  // Streaming SSE + JWT
  autoChatStream(
    message: string,
    conversationId: string,
    onChunk: (chunk: string) => void,
    onDone: () => void,
    onError: (err: any) => void
  ): () => void {
    const token = this.authService.getAccessToken();
    const url = `${this.apiUrl}/stream?message=${encodeURIComponent(message)}&conversationId=${encodeURIComponent(conversationId)}`;
    const controller = new AbortController();

    fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'text/event-stream',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      },
      signal: controller.signal
    })
    .then(response => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      const read = () => {
        reader.read().then(({ done, value }) => {
          if (done) { onDone(); return; }
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';
          for (const line of lines) {
            if (line.startsWith('data:')) {
              const data = line.slice(5).trim();
              if (data === '[DONE]') { onDone(); return; }
              if (data) onChunk(data);
            }
            if (line.startsWith('event: done')) { onDone(); return; }
          }
          read();
        }).catch(err => { if (err.name !== 'AbortError') onError(err); });
      };
      read();
    })
    .catch(err => { if (err.name !== 'AbortError') onError(err); });

    return () => controller.abort();
  }
}