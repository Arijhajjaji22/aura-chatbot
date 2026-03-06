import { Component } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs/internal/operators/filter';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
})
export class AppComponent {
  title = 'Angular Auth App';
    showNavbar = true;

  // ✅ Routes où la navbar est cachée
  private hiddenRoutes = ['/chat'];
   constructor(private router: Router) {}

 ngOnInit() {
  this.router.events
    .pipe(filter(event => event instanceof NavigationEnd))
    .subscribe((event: any) => {
      this.showNavbar = this.hiddenRoutes.indexOf(event.urlAfterRedirects) === -1;
    });
}
}
