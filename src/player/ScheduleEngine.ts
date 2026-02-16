import { Schedule, Playlist } from './types';

export class ScheduleEngine {
    /**
     * Determines which playlist should be active at the given time.
     * Implements priority-based resolution and "Specific over General" logic.
     */
    public resolveActivePlaylist(schedules: Schedule[], now: Date): Playlist | null {
        const currentYearDay = now.toISOString().split('T')[0];
        const currentTimeString = now.toTimeString().split(' ')[0]; // HH:mm:ss
        const dayOfWeek = now.getDay();

        const activeSchedules = schedules.filter(s => {
            // 1. Date Range Check
            if (s.startDate && currentYearDay < s.startDate) return false;
            if (s.endDate && currentYearDay > s.endDate) return false;

            // 2. Day of Week Check
            if (s.daysOfWeek.length > 0 && !s.daysOfWeek.includes(dayOfWeek)) return false;

            // 3. Time Range Check
            if (currentTimeString < s.startTime || currentTimeString > s.endTime) return false;

            return true;
        });

        if (activeSchedules.length === 0) return null;

        // Conflict Resolution: 
        // 1. Highest Priority first.
        // 2. If same priority, the one with narrower date range (more specific) wins.
        return activeSchedules.sort((a, b) => {
            if (b.priority !== a.priority) {
                return b.priority - a.priority;
            }

            // Specificity check (simplified: date range presence)
            const aIsSpecific = !!(a.startDate || a.endDate);
            const bIsSpecific = !!(b.startDate || b.endDate);

            if (aIsSpecific !== bIsSpecific) {
                return bIsSpecific ? 1 : -1;
            }

            return 0;
        })[0].playlist;
    }
}
