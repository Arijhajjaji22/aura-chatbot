import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ChatService {

  private apiUrl = 'http://localhost:9095/gemini';

  constructor(private http: HttpClient) {}

  private post(endpoint: string, message: string): Observable<string> {
    const headers = new HttpHeaders({ 'Content-Type': 'text/plain' });
    return this.http.post(`${this.apiUrl}/${endpoint}`, message, { headers, responseType: 'text' });
  }

  chat(question: string, conversationId: string): Observable<string> {
  return this.http.post(`${this.apiUrl}/chat?conversationId=${conversationId}`, 
    question, { responseType: 'text' });
}

chatRagPdf(question: string, conversationId: string): Observable<string> {
  return this.http.post(`${this.apiUrl}/rag/pdf?conversationId=${conversationId}`, 
    question, { responseType: 'text' });
}

chatRagApi(question: string, conversationId: string): Observable<string> {
  return this.http.post(`${this.apiUrl}/rag/api?conversationId=${conversationId}`, 
    question, { responseType: 'text' });
}

// ✅ Supprimer par conversationId
deleteMessages(conversationId: string): Observable<void> {
  return this.http.delete<void>(`${this.apiUrl}/messages/${conversationId}`);
}

}