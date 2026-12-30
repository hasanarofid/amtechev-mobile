import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'app_language';

const DICT = {
  en: {
    // Tabs & Common
    tab_home: 'Home',
    tab_claims: 'Claims',
    tab_payments: 'Payments',
    lang_label: 'Language',
    lang_en: 'EN',
    lang_bm: 'BM',
    back: 'Back',
    cancel: 'Cancel',
    save: 'Save',
    ok: 'OK',
    loading: 'Loading...',
    offline_saved_title: 'Saved Offline',
    offline_saved_msg: 'No internet connection detected. Your data has been saved locally and will sync automatically when you are back online.',
    pending_sync_title: 'Pending Offline Sync',
    pending_sync_sub: 'report(s) waiting for internet connection',
    sync_now: 'Sync Now',
    syncing: 'Syncing...',
    sync_done_title: 'Sync Complete',
    sync_done_msg: 'Offline reports have been uploaded to the server.',

    // Home (overview.js)
    hello: 'Hello',
    home_subtitle: 'Manage your installation jobs & claims easily.',
    submit_new_claim: 'Submit a new claim',
    submit_new_claim_desc: 'Choose a verified job and submit your claim in 4 easy steps.',
    get_started: 'Get started',
    claim_history: 'Claim history',
    claim_history_desc: 'Check your claim status',
    payment_history: 'Payment history',
    payment_history_desc: 'View your received payments',
    ready_to_claim_singular: 'verified job is ready for you to claim.',
    ready_to_claim_plural: 'verified jobs are ready for you to claim.',

    // Profile
    profile_title: 'Profile',
    payout_bank: 'PAYOUT BANK ACCOUNT',
    bank: 'Bank',
    account_no: 'Account No.',
    holder: 'Holder',
    account_status: 'ACCOUNT STATUS',
    email: 'Email',
    clear_cache: 'Clear App Cache & Notifications',
    logout: 'Log out',
    logout_confirm: 'Are you sure you want to log out? Local cache and push notifications for this account will be cleared.',
    not_set: 'Not set',

    // Notifications
    notifications_title: 'Notifications',
    all: 'All',
    unread: 'Unread',
    jobs: 'Jobs',
    claims: 'Claims',
    payments: 'Payments',
    no_notifications: 'No notifications yet',
    no_notifications_sub: 'Assigned installation jobs will appear here.',
    tap_job_details: 'Tap to view job details →',

    // Job Details (notification-detail.js)
    job_details_title: 'Job Details',
    reference: 'Reference',
    customer: 'Customer',
    whatsapp: 'WhatsApp',
    ev_charger: 'EV / Charger',
    schedule: 'Schedule',
    address: 'Address',
    status: 'Status',
    checked_in: 'Checked In',
    field_ops_workflow: 'Field Operations Workflow',
    check_in_btn: 'Check In',
    checked_in_btn: 'Checked In',
    checking_in_btn: 'Checking In...',
    update_status_btn: 'Update Status',
    open_site_inspection: 'Open Site Inspection Form',
    open_completion_report: 'Open Completion & EV Config',
    submit_auto_claim: 'Submit Auto-Claim',
    upload_report_title: 'Upload Report and Site Photo',
    upload_report_sub: 'Upload installation report & site photos for admin verification.',
    uploaded_suffix: 'uploaded',
    camera: 'Camera',
    gallery: 'Gallery',
    update_job_status: 'Update Job Status',
    reason_placeholder: 'Reason (required for Postponed, Cancelled, or Further Assessment)',
    save_status: 'Save Status',

    // Site Inspection
    site_inspection_title: 'Site Inspection',
    save_draft: 'Save Draft',
    submit_site_inspection: 'Submit Site Inspection',
    submitting: 'Submitting...',

    // Completion Report
    completion_title: 'Completion & EV Config',
    submit_completion: 'Submit Completion Report',

    // Claims & Payments
    claims_title: 'Claim history',
    no_claims: 'No claims yet',
    no_claims_sub: 'Your submitted installation claims will appear here.',
    payments_title: 'Payment history',
    total_received: 'TOTAL RECEIVED',
    no_payments: 'No payments yet',
    no_payments_sub: 'Approved claims paid by Finance will appear here.',
    auto_claim_title: 'Automatic Installer Claim',
    submit_auto_claim_btn: 'Submit Automatic Claim',
  },
  bm: {
    // Tabs & Common
    tab_home: 'Utama',
    tab_claims: 'Tuntutan',
    tab_payments: 'Bayaran',
    lang_label: 'Bahasa',
    lang_en: 'EN',
    lang_bm: 'BM',
    back: 'Kembali',
    cancel: 'Batal',
    save: 'Simpan',
    ok: 'OK',
    loading: 'Memuatkan...',
    offline_saved_title: 'Disimpan Secara Offline',
    offline_saved_msg: 'Tiada sambungan internet dikesan. Data anda telah disimpan di telefon dan akan dihantar automatik apabila talian kembali ada.',
    pending_sync_title: 'Laporan Menunggu Talian',
    pending_sync_sub: 'laporan menunggu sambungan internet',
    sync_now: 'Hantar Sekarang',
    syncing: 'Menghantar...',
    sync_done_title: 'Penghantaran Selesai',
    sync_done_msg: 'Semua laporan offline telah berjaya dihantar ke pelayan.',

    // Home (overview.js)
    hello: 'Hai',
    home_subtitle: 'Urus tugasan pemasangan & tuntutan anda dengan mudah.',
    submit_new_claim: 'Hantar tuntutan baharu',
    submit_new_claim_desc: 'Pilih kerja yang telah disahkan dan hantar tuntutan dalam 4 langkah mudah.',
    get_started: 'Mula sekarang',
    claim_history: 'Sejarah tuntutan',
    claim_history_desc: 'Semak status tuntutan anda',
    payment_history: 'Sejarah bayaran',
    payment_history_desc: 'Lihat bayaran yang telah diterima',
    ready_to_claim_singular: 'kerja disahkan sedia untuk dituntut.',
    ready_to_claim_plural: 'kerja disahkan sedia untuk dituntut.',

    // Profile
    profile_title: 'Profil',
    payout_bank: 'AKAUN BANK PEMBAYARAN',
    bank: 'Bank',
    account_no: 'No. Akaun',
    holder: 'Pemegang',
    account_status: 'STATUS AKAUN',
    email: 'E-mel',
    clear_cache: 'Kosongkan Cache & Notifikasi',
    logout: 'Log keluar',
    logout_confirm: 'Anda pasti mahu log keluar? Cache tempatan dan notifikasi untuk akaun ini akan dikosongkan.',
    not_set: 'Belum ditetapkan',

    // Notifications
    notifications_title: 'Notifikasi',
    all: 'Semua',
    unread: 'Belum Baca',
    jobs: 'Tugasan',
    claims: 'Tuntutan',
    payments: 'Bayaran',
    no_notifications: 'Tiada notifikasi lagi',
    no_notifications_sub: 'Tugasan pemasangan yang diagihkan akan dipaparkan di sini.',
    tap_job_details: 'Tekan untuk lihat butiran kerja →',

    // Job Details (notification-detail.js)
    job_details_title: 'Butiran Tugasan',
    reference: 'Rujukan',
    customer: 'Pelanggan',
    whatsapp: 'WhatsApp',
    ev_charger: 'EV / Pengecas',
    schedule: 'Jadual',
    address: 'Alamat',
    status: 'Status',
    checked_in: 'Daftar Masuk',
    field_ops_workflow: 'Aliran Kerja Lapangan',
    check_in_btn: 'Daftar Ketibaan',
    checked_in_btn: 'Telah Daftar',
    checking_in_btn: 'Mendaftar...',
    update_status_btn: 'Kemas Kini Status',
    open_site_inspection: 'Buka Borang Pemeriksaan Tapak',
    open_completion_report: 'Buka Laporan Siap & EV Config',
    submit_auto_claim: 'Hantar Tuntutan Automatik',
    upload_report_title: 'Muat Naik Laporan & Gambar Tapak',
    upload_report_sub: 'Muat naik laporan pemasangan & gambar tapak untuk pengesahan admin.',
    uploaded_suffix: 'dimuat naik',
    camera: 'Kamera',
    gallery: 'Galeri',
    update_job_status: 'Kemas Kini Status Kerja',
    reason_placeholder: 'Sebab (wajib untuk Ditangguh, Dibatalkan, atau Penilaian Lanjut)',
    save_status: 'Simpan Status',

    // Site Inspection
    site_inspection_title: 'Pemeriksaan Tapak',
    save_draft: 'Simpan Draf',
    submit_site_inspection: 'Hantar Pemeriksaan Tapak',
    submitting: 'Menghantar...',

    // Completion Report
    completion_title: 'Laporan Siap & Konfigurasi EV',
    submit_completion: 'Hantar Laporan Siap',

    // Claims & Payments
    claims_title: 'Sejarah tuntutan',
    no_claims: 'Tiada tuntutan lagi',
    no_claims_sub: 'Tuntutan pemasangan yang dihantar akan dipaparkan di sini.',
    payments_title: 'Sejarah bayaran',
    total_received: 'JUMLAH DITERIMA',
    no_payments: 'Tiada bayaran lagi',
    no_payments_sub: 'Tuntutan yang telah dibayar oleh Kewangan akan dipaparkan di sini.',
    auto_claim_title: 'Tuntutan Installer Automatik',
    submit_auto_claim_btn: 'Hantar Tuntutan Automatik',
  },
};

const LanguageContext = createContext({
  lang: 'bm',
  setLang: () => {},
  toggleLang: () => {},
  t: (key) => DICT.bm[key] || key,
});

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState('bm');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((saved) => {
      if (saved === 'en' || saved === 'bm') {
        setLangState(saved);
      }
    });
  }, []);

  const setLang = useCallback(async (next) => {
    const valid = next === 'en' ? 'en' : 'bm';
    setLangState(valid);
    await AsyncStorage.setItem(STORAGE_KEY, valid);
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'bm' ? 'en' : 'bm');
  }, [lang, setLang]);

  const t = useCallback(
    (key) => DICT[lang]?.[key] ?? DICT.en[key] ?? key,
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useTranslation() {
  return useContext(LanguageContext);
}
