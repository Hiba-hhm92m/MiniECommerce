import { Component, inject, OnInit, signal } from '@angular/core';

import { MeResponse } from '../../../core/models/auth.model';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-account',
  imports: [],
  templateUrl: './account.component.html',
  styleUrl: './account.component.scss'
})
export class AccountComponent implements OnInit {
  private readonly auth = inject(AuthService);

  readonly me = signal<MeResponse | null>(null);
  readonly error = signal(false);

  ngOnInit(): void {
    this.auth.me().subscribe({
      next: me => this.me.set(me),
      error: () => this.error.set(true)
    });
  }
}