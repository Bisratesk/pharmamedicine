import { Component, computed, OnDestroy, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ActivityService } from '../../../core/services/activity';
import { ActivityLog } from '../../../core/models/activity.model';
import { RealtimeService } from '../../../core/services/realtime';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-activity-monitor',
  imports: [RouterLink, DatePipe],
  styleUrl: './activity-monitor.css',
  templateUrl: './activity-monitor.html',
})
export class ActivityMonitor implements OnInit, OnDestroy {
  activities = signal<ActivityLog[]>([]);
  loading = signal(true);
  searchQuery = signal('');
  error = signal('');
  private seenActivityId = signal<number | null>(null);
  private requestInFlight = false;
  private realtimeSubscription: Subscription;

  unreadCount = computed(() => {
    const seenId = this.seenActivityId();
    return seenId === null ? 0 : this.activities().filter(activity => activity.id > seenId).length;
  });

  filteredActivities = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    if (!q) return this.activities();
    return this.activities().filter(a =>
      a.message.toLowerCase().includes(q)
    );
  });

  constructor(private activityService: ActivityService, realtime: RealtimeService) {
    this.realtimeSubscription = realtime.activityChanged$.subscribe(activity => this.addActivity(activity));
  }

  ngOnInit() {
    this.load();
  }

  ngOnDestroy() {
    this.realtimeSubscription.unsubscribe();
  }

  load(showLoading = true) {
    if (this.requestInFlight) return;

    this.requestInFlight = true;
    if (showLoading) {
      this.loading.set(true);
      this.error.set('');
    }

    this.activityService.getAll().subscribe({
      next: list => {
        this.activities.update(current => this.mergeActivities([...list, ...current]));
        if (this.seenActivityId() === null) {
          this.seenActivityId.set(list.length ? Math.max(...list.map(activity => activity.id)) : 0);
        }
        this.loading.set(false);
        this.error.set('');
        this.requestInFlight = false;
      },
      error: err => {
        this.loading.set(false);
        this.error.set(err instanceof Error ? err.message : 'Unable to load activity logs.');
        this.requestInFlight = false;
      },
    });
  }

  private addActivity(activity: ActivityLog) {
    this.activities.update(current => this.mergeActivities([activity, ...current]));
  }

  private mergeActivities(activities: ActivityLog[]): ActivityLog[] {
    return [...new Map(activities.map(activity => [activity.id, activity])).values()]
      .sort((a, b) => b.id - a.id)
      .slice(0, 50);
  }

  getBadgeClass(message: string): string {
    const text = message.toLowerCase();
    if (text.includes('added') || text.includes('registered')) return 'badge-add';
    if (text.includes('approved')) return 'badge-success';
    if (text.includes('rejected') || text.includes('removed')) return 'badge-danger';
    if (text.includes('updated')) return 'badge-info';
    return 'badge-neutral';
  }

  getBadgeLabel(message: string): string {
    const text = message.toLowerCase();
    if (text.includes('registered')) return 'REGISTRATION';
    if (text.includes('approved')) return 'APPROVED';
    if (text.includes('rejected')) return 'REJECTED';
    if (text.includes('added')) return 'ADDED';
    if (text.includes('removed')) return 'REMOVED';
    if (text.includes('updated')) return 'UPDATED';
    return 'SYSTEM';
  }
}
