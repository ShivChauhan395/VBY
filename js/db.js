// ==============================================================================
// VBY - CA Office Management System
// Supabase Database Adapter & Real-Time Sync Service
// ==============================================================================

const SUPABASE_URL = 'https://kmiibpyfwwzmaoghzhnu.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_n5Mzmo86ZPNFraS91iKDRA_zXqaJhu5';

let supabaseClient = null;
let realtimeChannel = null;

function getSupabase() {
  if (!supabaseClient) {
    const sb = (typeof window !== 'undefined' && window.supabase) || (typeof supabase !== 'undefined' ? supabase : null);
    if (sb && typeof sb.createClient === 'function') {
      supabaseClient = sb.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      console.log('[DB] Supabase client initialized.');
    } else {
      console.error('[DB] Supabase library not available. window.supabase:', typeof window !== 'undefined' ? typeof window.supabase : 'no window');
    }
  }
  return supabaseClient;
}

// Date helpers: 'DD/MM/YYYY' <-> 'YYYY-MM-DD'
function dbToUiDate(isoStr) {
  if (!isoStr) return '';
  const s = String(isoStr).trim();
  const parts = s.split('-');
  if (parts.length === 3) return parts[2].padStart(2, '0') + '/' + parts[1].padStart(2, '0') + '/' + parts[0];
  return s;
}

function uiToDbDate(dStr) {
  if (!dStr) return null;
  const s = String(dStr).trim();
  const m = s.match(/^(\d{1,2})[\/\.-](\d{1,2})[\/\.-](\d{4})$/);
  if (m) return m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) return iso[0];
  return null;
}

function toNum(v, def = 0) {
  if (v === null || v === undefined || v === '') return def;
  const n = typeof v === 'number' ? v : Number(String(v).replace(/[₹,\s]/g, ''));
  return Number.isFinite(n) ? n : def;
}

// Convert DB row to UI record
function dbRecordToUi(row) {
  return {
    id: row.id,
    serial: Number(row.serial),
    area: row.area || 'Surat',
    name: row.name || '',
    mobile: row.mobile || '',
    portalId: row.portal_id || '',
    portalPassword: row.portal_password || '',
    appNo: row.app_no || '',
    submission: dbToUiDate(row.submission_date),
    sanction: dbToUiDate(row.sanction_date),
    reference: row.reference || '',
    dealer: row.dealer || '',
    exShow: toNum(row.ex_show),
    onRoad: toNum(row.on_road),
    dealerRate: toNum(row.dealer_rate, 1.30),
    feesDecided: toNum(row.fees_decided),
    feeReceived: toNum(row.fee_received),
    receivedDate: dbToUiDate(row.received_date),
    receivedBy: row.received_by || '',
    dicRate: toNum(row.dic_rate, 1.05),
    paymentDecided: toNum(row.payment_decided),
    paymentPaid: toNum(row.payment_paid),
    paymentDate: dbToUiDate(row.payment_date),
    paidBy: row.paid_by || '',
    netAmount: toNum(row.net_amount),
    remarks: row.remarks || '',
    dicCommission: toNum(row.payment_decided)
  };
}

// Convert UI record to DB row
function uiRecordToDb(r) {
  const onRoad = toNum(r.onRoad);
  const dealerRate = toNum(r.dealerRate, 1.30);
  const dicRate = toNum(r.dicRate, 1.05);
  const feeReceived = toNum(r.feeReceived);
  const paymentPaid = toNum(r.paymentPaid);

  const feesDecided = toNum(r.feesDecided) || Number((onRoad * dealerRate / 100).toFixed(2));
  const paymentDecided = toNum(r.paymentDecided) || Number((onRoad * dicRate / 100).toFixed(2));
  const netAmount = Number((feeReceived - paymentPaid).toFixed(2));

  const row = {
    area: r.area || 'Surat',
    name: String(r.name || '').trim(),
    mobile: String(r.mobile || '').trim(),
    portal_id: r.portalId ? String(r.portalId).trim() : null,
    portal_password: r.portalPassword ? String(r.portalPassword).trim() : null,
    app_no: r.appNo ? String(r.appNo).trim() : null,
    submission_date: uiToDbDate(r.submission),
    sanction_date: uiToDbDate(r.sanction),
    reference: r.reference ? String(r.reference).trim() : null,
    dealer: r.dealer ? String(r.dealer).trim() : null,
    ex_show: toNum(r.exShow),
    on_road: onRoad,
    dealer_rate: dealerRate,
    fees_decided: feesDecided,
    fee_received: feeReceived,
    received_date: uiToDbDate(r.receivedDate),
    received_by: r.receivedBy || null,
    dic_rate: dicRate,
    payment_decided: paymentDecided,
    payment_paid: paymentPaid,
    payment_date: uiToDbDate(r.paymentDate),
    paid_by: r.paidBy || null,
    net_amount: netAmount,
    remarks: r.remarks ? String(r.remarks).trim() : null,
    is_deleted: false
  };

  if (r.serial) row.serial = Number(r.serial);
  return row;
}

const DB = {
  status: 'connecting',

  updateStatus(status) {
    this.status = status;
    const badge = document.getElementById('syncStatusBadge');
    if (!badge) return;
    if (status === 'synced') {
      badge.style.display = 'inline-flex';
      badge.style.background = '#e6f7ef';
      badge.style.color = '#107c41';
      badge.innerHTML = '● Cloud Synced';
      badge.title = 'Connected to Supabase. Live sync active.';
    } else if (status === 'syncing') {
      badge.style.display = 'inline-flex';
      badge.style.background = '#eef3fc';
      badge.style.color = '#2563eb';
      badge.innerHTML = '◌ Syncing...';
    } else {
      badge.style.display = 'inline-flex';
      badge.style.background = '#fef3e7';
      badge.style.color = '#c2410c';
      badge.innerHTML = '▲ Local Cache';
      badge.title = 'Offline or connecting. Changes saved locally.';
    }
  },

  // 1. Load All Applications
  async loadApplications() {
    const sb = getSupabase();
    if (!sb) return null;
    try {
      this.updateStatus('syncing');
      const { data, error } = await sb
        .from('applications')
        .select('*')
        .eq('is_deleted', false)
        .order('serial', { ascending: true });

      if (error) throw error;
      this.updateStatus('synced');
      return data.map(dbRecordToUi);
    } catch (err) {
      console.error('[DB] Failed to load applications:', err);
      this.updateStatus('offline');
      return null;
    }
  },

  // 2. Save Application (Insert or Update)
  async saveApplication(uiRecord, isNew = false) {
    const sb = getSupabase();
    const dbRow = uiRecordToDb(uiRecord);
    if (!sb) return null;

    try {
      this.updateStatus('syncing');
      let result;

      if (!isNew && uiRecord.id) {
        // Update existing record by UUID id
        result = await sb
          .from('applications')
          .update(dbRow)
          .eq('id', uiRecord.id)
          .select()
          .single();
      } else if (!isNew && uiRecord.serial) {
        // Update existing record by serial
        result = await sb
          .from('applications')
          .update(dbRow)
          .eq('serial', Number(uiRecord.serial))
          .select()
          .single();
      } else {
        // Insert new record with the serial number from the form (falls back to PostgreSQL sequence if unset)
        result = await sb
          .from('applications')
          .insert(dbRow)
          .select()
          .single();
      }

      if (result.error) {
        console.error('[DB] saveApplication error:', result.error);
        throw result.error;
      }
      this.updateStatus('synced');
      return dbRecordToUi(result.data);
    } catch (err) {
      const msg = err.message || (err.error && err.error.message) || JSON.stringify(err);
      console.error('[DB] Failed to save application:', msg);
      this.updateStatus('offline');
      return null;
    }
  },

  // 3. Delete Application (Permanent from DB by UUID or Serial)
  async deleteApplication(serialOrId) {
    const sb = getSupabase();
    if (!sb || !serialOrId) return false;
    try {
      this.updateStatus('syncing');
      let error = null;
      if (typeof serialOrId === 'string' && serialOrId.length > 20 && serialOrId.includes('-')) {
        const res = await sb.from('applications').delete().eq('id', serialOrId);
        error = res.error;
      } else {
        const res = await sb.from('applications').delete().eq('serial', Number(serialOrId));
        error = res.error;
      }

      if (error) throw error;
      this.updateStatus('synced');
      return true;
    } catch (err) {
      console.error('[DB] Failed to delete application:', err);
      this.updateStatus('offline');
      return false;
    }
  },

  // 3b. Batch Delete Applications (Permanent from DB by UUIDs & Serials)
  async batchDeleteApplications(items) {
    const sb = getSupabase();
    if (!sb || !items || !items.length) return false;
    try {
      this.updateStatus('syncing');
      
      const ids = [];
      const serials = [];
      for (const item of items) {
        if (typeof item === 'object' && item !== null) {
          if (item.id) ids.push(item.id);
          if (item.serial) serials.push(Number(item.serial));
        } else if (typeof item === 'string' && item.length > 20 && item.includes('-')) {
          ids.push(item);
        } else {
          const s = Number(item);
          if (!isNaN(s) && s > 0) serials.push(s);
        }
      }

      // 1. Delete by UUID primary keys
      if (ids.length > 0) {
        for (let i = 0; i < ids.length; i += 50) {
          const batch = ids.slice(i, i + 50);
          const { error } = await sb.from('applications').delete().in('id', batch);
          if (error) console.warn('[DB] Batch delete by id warning:', error);
        }
      }

      // 2. Delete by Serial numbers
      if (serials.length > 0) {
        for (let i = 0; i < serials.length; i += 50) {
          const batch = serials.slice(i, i + 50);
          const { error } = await sb.from('applications').delete().in('serial', batch);
          if (error) {
            console.error('[DB] Error batch deleting applications by serial:', error);
            throw error;
          }
        }
      }

      this.updateStatus('synced');
      return true;
    } catch (err) {
      console.error('[DB] Failed batch delete applications:', err);
      this.updateStatus('offline');
      return false;
    }
  },

  // 4. Bulk Payment Update
  async bulkUpdatePayments(updatesList) {
    const sb = getSupabase();
    if (!sb || !updatesList.length) return false;
    try {
      this.updateStatus('syncing');
      for (const item of updatesList) {
        const patch = {};
        if (item.sanction !== undefined) patch.sanction_date = uiToDbDate(item.sanction);
        if (item.paymentDate !== undefined) patch.payment_date = uiToDbDate(item.paymentDate);
        if (item.paidBy !== undefined) patch.paid_by = item.paidBy || null;
        if (item.paymentPaid !== undefined) {
          patch.payment_paid = toNum(item.paymentPaid);
          if (item.feeReceived !== undefined) {
            patch.net_amount = Number((toNum(item.feeReceived) - toNum(item.paymentPaid)).toFixed(2));
          }
        }

        await sb.from('applications').update(patch).eq('serial', Number(item.serial));
      }
      this.updateStatus('synced');
      return true;
    } catch (err) {
      console.error('[DB] Bulk update failed:', err);
      this.updateStatus('offline');
      return false;
    }
  },

  
  // Batch Upsert Applications (For Excel import)
  async batchUpsertApplications(recordsList) {
    const sb = getSupabase();
    if (!sb || !recordsList.length) return false;
    try {
      this.updateStatus('syncing');
      const dbRows = recordsList.map(uiRecordToDb);
      for (let i = 0; i < dbRows.length; i += 50) {
        const batch = dbRows.slice(i, i + 50);
        const { error } = await sb.from('applications').upsert(batch, { onConflict: 'serial' });
        if (error) {
          console.error('[DB] Upsert error in batch:', error);
          throw error;
        }
      }
      this.updateStatus('synced');
      return true;
    } catch (err) {
      console.error('[DB] Batch upsert failed:', err);
      this.updateStatus('offline');
      return false;
    }
  },

// 5. Load P&L Entries
  async loadPnlEntries() {
    const sb = getSupabase();
    if (!sb) return null;
    try {
      const { data, error } = await sb
        .from('pnl_entries')
        .select('*')
        .eq('is_deleted', false)
        .order('entry_date', { ascending: false });

      if (error) throw error;
      return data.map(row => ({
        id: row.entry_id || row.id,
        dbId: row.id,
        type: row.type,
        date: row.entry_date,
        amount: toNum(row.amount),
        category: row.category || '',
        description: row.description || ''
      }));
    } catch (err) {
      console.error('[DB] Failed to load P&L entries:', err);
      return null;
    }
  },

  // 6. Save P&L Entry
  async savePnlEntry(entry) {
    const sb = getSupabase();
    if (!sb) return null;
    try {
      this.updateStatus('syncing');
      const row = {
        entry_id: entry.id,
        type: entry.type,
        entry_date: entry.date,
        amount: toNum(entry.amount),
        category: entry.category || '',
        description: entry.description || '',
        is_deleted: false
      };

      const { data, error } = await sb
        .from('pnl_entries')
        .upsert(row, { onConflict: 'entry_id' })
        .select()
        .single();

      if (error) throw error;
      this.updateStatus('synced');
      return data;
    } catch (err) {
      console.error('[DB] Failed to save P&L entry:', err);
      this.updateStatus('offline');
      return null;
    }
  },

  // 7. Delete P&L Entry (Permanent from DB)
  async deletePnlEntry(entryId) {
    const sb = getSupabase();
    if (!sb) return false;
    try {
      const { error } = await sb
        .from('pnl_entries')
        .delete()
        .eq('entry_id', entryId);

      if (error) throw error;
      return true;
    } catch (err) {
      console.error('[DB] Failed to delete P&L entry:', err);
      return false;
    }
  },

  // 8. Load Settings
  async loadSettings() {
    const sb = getSupabase();
    if (!sb) return null;
    try {
      const { data, error } = await sb
        .from('app_settings')
        .select('*')
        .eq('id', 'global_settings')
        .maybeSingle();

      if (error) throw error;
      if (!data) return null;

      return {
        name: data.app_name || 'VBY',
        dic: toNum(data.default_dic, 1.05),
        dealer: toNum(data.default_dealer, 1.30),
        dealers: Array.isArray(data.dealers) ? data.dealers : [],
        portalCommonId: data.portal_common_id || '',
        portalCommonPass: data.portal_common_pass || '',
        portalValsadId: data.portal_valsad_id || '',
        portalValsadPass: data.portal_valsad_pass || '',
        reportPassword: data.report_password || 'admin123'
      };
    } catch (err) {
      console.error('[DB] Failed to load settings:', err);
      return null;
    }
  },

  // 9. Save Settings
  async saveSettings(st) {
    const sb = getSupabase();
    if (!sb) return false;
    try {
      this.updateStatus('syncing');
      const row = {
        id: 'global_settings',
        app_name: st.name || 'VBY',
        default_dic: toNum(st.dic, 1.05),
        default_dealer: toNum(st.dealer, 1.30),
        dealers: st.dealers || [],
        portal_common_id: st.portalCommonId || '',
        portal_common_pass: st.portalCommonPass || '',
        portal_valsad_id: st.portalValsadId || '',
        portal_valsad_pass: st.portalValsadPass || '',
        report_password: st.reportPassword || 'admin123'
      };

      // Use update directly on singleton row (avoids missing INSERT RLS policy on anon)
      let { error } = await sb
        .from('app_settings')
        .update(row)
        .eq('id', 'global_settings');

      if (error) {
        console.warn('[DB] Update settings failed, trying upsert fallback:', error);
        const res = await sb.from('app_settings').upsert({ id: 'global_settings', ...row });
        error = res.error;
      }
      if (error) throw error;
      this.updateStatus('synced');
      return true;
    } catch (err) {
      console.error('[DB] Failed to save settings:', err);
      this.updateStatus('offline');
      return false;
    }
  },

  // 10. Load Activity Logs
  async loadLogs() {
    const sb = getSupabase();
    if (!sb) return null;
    try {
      const { data, error } = await sb
        .from('activity_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(500);

      if (error) throw error;
      return data.map(l => ({
        time: new Date(l.created_at).toLocaleString('en-GB'),
        action: l.action,
        serial: l.serial || '',
        name: l.name || '',
        detail: l.detail || '',
        pc: l.pc || 'Office PC'
      }));
    } catch (err) {
      console.error('[DB] Failed to load logs:', err);
      return null;
    }
  },

  // 11. Add Activity Log
  async addLog(action, serial, name, detail, pc) {
    const sb = getSupabase();
    if (!sb) return;
    try {
      await sb.from('activity_logs').insert({
        action,
        serial: serial ? Number(serial) : null,
        name: name || '',
        detail: detail || '',
        pc: pc || (window.location && window.location.hostname) || 'Office PC'
      });
    } catch (err) {
      console.warn('[DB] Log write failed:', err);
    }
  },

  // 12. Setup Realtime Multi-PC Subscriptions
  setupRealtime(callbacks = {}) {
    const sb = getSupabase();
    if (!sb) return;

    if (realtimeChannel) {
      sb.removeChannel(realtimeChannel);
    }

    realtimeChannel = sb
      .channel('vby-office-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'applications' }, (payload) => {
        console.log('[Realtime] Application changed on another PC:', payload.eventType);
        if (callbacks.onApplicationsChange) callbacks.onApplicationsChange(payload);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pnl_entries' }, (payload) => {
        console.log('[Realtime] P&L entry changed on another PC:', payload.eventType);
        if (callbacks.onPnlChange) callbacks.onPnlChange(payload);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'app_settings' }, (payload) => {
        console.log('[Realtime] Settings changed on another PC:', payload.eventType);
        if (callbacks.onSettingsChange) callbacks.onSettingsChange(payload);
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'activity_logs' }, (payload) => {
        if (callbacks.onLogsChange) callbacks.onLogsChange(payload);
      })
      .subscribe((status) => {
        console.log('[Realtime] Subscription status:', status);
        if (status === 'SUBSCRIBED') {
          console.log('[Realtime] Multi-PC instant synchronization active.');
          DB.updateStatus('synced');
        }
      });
  }
};

window.DB = DB;
