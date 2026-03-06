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

  chat(message: string): Observable<string> {
    return this.post('chat', message);
  }

  chatRagPdf(message: string): Observable<string> {
    return this.post('rag/pdf', message);
  }

  chatRagApi(message: string): Observable<string> {
    return this.post('rag/api', message);
  }
}