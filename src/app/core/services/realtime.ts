import { Injectable, signal } from '@angular/core';
import type { HubConnection } from '@microsoft/signalr';
import { Subject } from 'rxjs';
import { API_URL } from '../api';
import { ActivityLog } from '../models/activity.model';
import { PharmacyStatus } from '../models/pharmacy.model';

export type RealtimeStatus = 'disconnected' | 'connecting' | 'connected' | 'reconnecting';

export interface StockChangedEvent {
  pharmacyId: number;
  operation: 'added' | 'updated' | 'removed';
}

export interface PharmacyChangedEvent {
  pharmacyId: number;
  status: PharmacyStatus;
}

@Injectable({ providedIn: 'root' })
export class RealtimeService {
  readonly status = signal<RealtimeStatus>('disconnected');
  readonly stockChanged$ = new Subject<StockChangedEvent>();
  readonly activityChanged$ = new Subject<ActivityLog>();
  readonly pharmacyChanged$ = new Subject<PharmacyChangedEvent>();

  private connection?: HubConnection;
  private connectionPromise?: Promise<void>;
  private retryTimer?: ReturnType<typeof setTimeout>;
  private manuallyStopped = false;
  private generation = 0;

  connect(): Promise<void> {
    if (!localStorage.getItem('token')) return Promise.resolve();

    this.manuallyStopped = false;
    if (this.connection && this.connection.state !== 'Disconnected') return Promise.resolve();
    if (this.connectionPromise) return this.connectionPromise;

    const generation = this.generation;
    this.status.set('connecting');
    this.connectionPromise = this.startConnection(generation).finally(() => {
      this.connectionPromise = undefined;
    });
    return this.connectionPromise;
  }

  private async startConnection(generation: number) {
    try {
      const connection = this.connection ?? await this.createConnection();
      if (generation !== this.generation || this.manuallyStopped) return;
      this.connection = connection;
      if (connection.state === 'Disconnected') await connection.start();
      if (generation === this.generation) this.status.set('connected');
    } catch {
      if (generation !== this.generation || this.manuallyStopped) return;
      this.status.set('disconnected');
      this.scheduleRetry();
    }
  }

  disconnect() {
    this.manuallyStopped = true;
    this.generation++;
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.retryTimer = undefined;

    const connection = this.connection;
    this.connection = undefined;
    this.status.set('disconnected');
    if (connection) void connection.stop();
  }

  private async createConnection(): Promise<HubConnection> {
    const { HubConnectionBuilder } = await import('@microsoft/signalr');
    const baseUrl = API_URL.replace(/\/api\/?$/, '');
    const connection = new HubConnectionBuilder()
      .withUrl(`${baseUrl}/hubs/realtime`, {
        accessTokenFactory: () => localStorage.getItem('token') ?? '',
      })
      .withAutomaticReconnect()
      .build();

    connection.on('StockChanged', (event: StockChangedEvent) => this.stockChanged$.next(event));
    connection.on('ActivityChanged', (event: ActivityLog) => this.activityChanged$.next(event));
    connection.on('PharmacyChanged', (event: PharmacyChangedEvent) => this.pharmacyChanged$.next(event));
    connection.onreconnecting(() => this.status.set('reconnecting'));
    connection.onreconnected(() => this.status.set('connected'));
    connection.onclose(() => {
      this.status.set('disconnected');
      if (!this.manuallyStopped) this.scheduleRetry();
    });

    return connection;
  }

  private scheduleRetry() {
    if (this.manuallyStopped || !localStorage.getItem('token') || this.retryTimer) return;
    this.retryTimer = setTimeout(() => {
      this.retryTimer = undefined;
      this.connect();
    }, 5000);
  }
}
