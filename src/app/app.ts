import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Navbar } from './shared/navbar/navbar';
import { AuthService } from './core/services/auth';
import { RealtimeService } from './core/services/realtime';

@Component({
  imports: [RouterOutlet, Navbar,],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  constructor(auth: AuthService, realtime: RealtimeService) {
    if (auth.currentUser()) realtime.connect();
  }
}