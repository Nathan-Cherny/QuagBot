'use server';

import { createClient } from '@/lib/supabase/server';

export async function saveQuotaSettings(classroomId, update) {
  const supabase = await createClient();

  const { error } = await supabase.rpc('update_global_quota_settings', {
    p_classroom_id: classroomId,
    p_daily_limit: update.daily_limit,
    p_dates_till_reset: update.dates_till_reset,
    p_automaticreset: update.automaticreset,
    p_warning_threshold: update.warning_threshold,
    p_warningreset: update.warningreset,
    p_deadlock_flag: update.deadlock_flag,
  });

  if (error) {
    throw new Error(error.message);
  }
}