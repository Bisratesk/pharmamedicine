import { Component, signal, OnDestroy, computed } from '@angular/core';
import { ActivityService } from '../../../core/services/activity';
import { ActivityLog as ActivityEntry } from '../../../core/models/activity.model';
import { RealtimeService } from '../../../core/services/realtime';
import { Subscription } from 'rxjs';


@Component({
  selector: 'app-activity-log',
  styleUrl: './activity-log.css',
  templateUrl: './activity-log.html',
})
export class ActivityLog implements OnDestroy {
  entries = signal<ActivityEntry[]>([]);
  seenId = signal(0);
  open = signal(false);
  unread = computed(() => this.entries().filter(e => e.id > this.seenId()).length);
  private initialised = false;
  private realtimeSubscription: Subscription;

  constructor(private activity: ActivityService, realtime: RealtimeService) {
    this.realtimeSubscription = realtime.activityChanged$.subscribe(entry => this.addEntry(entry));
    this.load();
  }

  ngOnDestroy() {
    this.realtimeSubscription.unsubscribe();
  }

  load() {
    this.activity.getAll().subscribe({
      next: list => {
        this.entries.update(current => this.mergeEntries([...list, ...current]));
        const newest = list.length ? list[0].id : 0;
        if (!this.initialised || this.open()) {
          this.seenId.set(newest);
          this.initialised = true;
        }
      },
      error: () => {},
    });
  }

  private addEntry(entry: ActivityEntry) {
    this.entries.update(entries => this.mergeEntries([entry, ...entries]));
  }

  private mergeEntries(entries: ActivityEntry[]): ActivityEntry[] {
    return [...new Map(entries.map(entry => [entry.id, entry])).values()]
      .sort((a, b) => b.id - a.id)
      .slice(0, 50);
  }
}