import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_CONFIG, cloneConfig } from '../config';
import schemesData from '../data/schemes.json';
import { createAuditEntry } from '../engine/audit';
import { formatINR } from '../engine/format';
import type {
  AppConfig,
  AuditAction,
  AuditEntry,
  ConsentScopes,
  ConsentState,
  DisputeRecord,
  LanguageCode,
  Profile,
  Scheme,
} from '../engine/types';
import i18n from '../i18n';

const DEFAULT_SCHEMES: Scheme[] = schemesData as Scheme[];

const INITIAL_PROFILE: Profile = {
  purpose: 'business',
  projectType: 'food_stall',
  savingsOnlyMode: false,
  householdSize: 4,
};

const INITIAL_CONSENT: ConsentState = {
  scopes: {
    income: true,
    category: true,
    location: true,
    education: true,
  },
};

export interface AppState {
  language: LanguageCode;
  highContrast: boolean;
  largeText: boolean;
  tourCompleted: boolean;
  consent: ConsentState;
  profile: Profile;
  wizardStep: number;
  selectedPartnerId: string | null;
  checkedDocs: Record<string, boolean>;
  disputes: DisputeRecord[];
  auditLog: AuditEntry[];
  auditBackupBeforeTamper: AuditEntry[] | null;
  config: AppConfig;
  schemes: Scheme[];
  toastMessage: string | null;

  setLanguage: (lang: LanguageCode) => void;
  toggleHighContrast: () => void;
  toggleLargeText: () => void;
  completeTour: () => void;
  resetTour: () => void;
  setConsentScope: (scope: keyof ConsentScopes, value: boolean) => void;
  saveConsent: (scopes: ConsentScopes) => Promise<void>;
  updateProfile: (patch: Partial<Profile>) => void;
  resetApplicantProfile: () => void;
  setWizardStep: (step: number) => void;
  loadPersonaProfile: (profile: Profile, personaLabel: string) => Promise<void>;
  setSelectedPartner: (partnerId: string | null) => void;
  toggleDoc: (docId: string) => void;
  appendAudit: (
    action: AuditAction,
    summary: string,
    inputsSummary: string,
    resultSummary: string,
  ) => Promise<void>;
  recordDispute: (dispute: Omit<DisputeRecord, 'id' | 'time'>) => Promise<void>;
  setAuditLogRaw: (entries: AuditEntry[], backup?: AuditEntry[] | null) => void;
  restoreAuditBackup: () => void;
  updateLiveConfigAndSchemes: (config: AppConfig, schemes: Scheme[]) => Promise<void>;
  resetLiveConfigAndSchemes: () => Promise<void>;
  showToast: (msg: string) => void;
  clearToast: () => void;
  revokeAndDeleteAll: () => void;
}

export const STORAGE_KEY = 'schemesaathi_state_v1';

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      language: 'en',
      highContrast: false,
      largeText: false,
      tourCompleted: false,
      consent: {
        scopes: { ...INITIAL_CONSENT.scopes },
      },
      profile: { ...INITIAL_PROFILE },
      wizardStep: 0,
      selectedPartnerId: null,
      checkedDocs: {},
      disputes: [],
      auditLog: [],
      auditBackupBeforeTamper: null,
      config: cloneConfig(DEFAULT_CONFIG),
      schemes: DEFAULT_SCHEMES.map((s) => ({ ...s })),
      toastMessage: null,

      setLanguage: (lang) => {
        void i18n.changeLanguage(lang);
        set({ language: lang });
      },

      toggleHighContrast: () => set((s) => ({ highContrast: !s.highContrast })),
      toggleLargeText: () => set((s) => ({ largeText: !s.largeText })),
      completeTour: () => set({ tourCompleted: true }),
      resetTour: () => set({ tourCompleted: false }),

      setConsentScope: (scope, value) =>
        set((s) => ({
          consent: {
            ...s.consent,
            scopes: {
              ...s.consent.scopes,
              [scope]: value,
            },
          },
        })),

      saveConsent: async (scopes) => {
        const hadReceipt = Boolean(get().consent.receiptId);
        const receiptId = `RCP-${Date.now().toString(36).toUpperCase()}`;
        const acceptedAt = new Date().toISOString();
        set({
          consent: {
            acceptedAt,
            receiptId,
            scopes: { ...scopes },
          },
        });
        const summary = `Consent scopes saved (${receiptId})`;
        const inputs = Object.entries(scopes)
          .map(([k, v]) => `${k}:${v ? 'on' : 'off'}`)
          .join(', ');
        await get().appendAudit(
          hadReceipt ? 'consent_updated' : 'consent_granted',
          summary,
          inputs,
          `receipt:${receiptId}`,
        );
      },

      updateProfile: (patch) =>
        set((s) => ({
          profile: {
            ...s.profile,
            ...patch,
          },
        })),

      resetApplicantProfile: () =>
        set({
          profile: { ...INITIAL_PROFILE },
          wizardStep: 0,
          selectedPartnerId: null,
          checkedDocs: {},
        }),

      setWizardStep: (step) => set({ wizardStep: Math.max(0, Math.min(4, step)) }),

      loadPersonaProfile: async (profile, personaLabel) => {
        const receiptId = get().consent.receiptId ?? `RCP-${Date.now().toString(36).toUpperCase()}`;
        const acceptedAt = get().consent.acceptedAt ?? new Date().toISOString();
        set({
          profile: { ...profile },
          wizardStep: 4,
          selectedPartnerId: null,
          consent: {
            receiptId,
            acceptedAt,
            scopes: {
              income: true,
              category: true,
              location: true,
              education: true,
            },
          },
        });
        await get().appendAudit(
          'recommendation_generated',
          `Loaded synthetic persona: ${personaLabel}`,
          `purpose:${profile.purpose}, cost:${formatINR(profile.projectCost ?? 0)}, income:${formatINR(profile.annualFamilyIncome ?? 0)}`,
          `district:${profile.district ?? 'none'}`,
        );
      },

      setSelectedPartner: (partnerId) => set({ selectedPartnerId: partnerId }),

      toggleDoc: (docId) =>
        set((s) => ({
          checkedDocs: {
            ...s.checkedDocs,
            [docId]: !s.checkedDocs[docId],
          },
        })),

      appendAudit: async (action, summary, inputsSummary, resultSummary) => {
        const current = get().auditLog;
        try {
          const entry = await createAuditEntry(current, {
            action,
            summary,
            inputsSummary,
            resultSummary,
          });
          set((s) => ({
            auditLog: [...s.auditLog, entry],
            auditBackupBeforeTamper: null,
          }));
        } catch {
          // Graceful fallback if SubtleCrypto is unavailable in insecure contexts
        }
      },

      recordDispute: async (dispute) => {
        const record: DisputeRecord = {
          ...dispute,
          id: `DSP-${Date.now().toString(36).toUpperCase()}`,
          time: new Date().toISOString(),
        };
        set((s) => ({
          disputes: [record, ...s.disputes],
        }));
        await get().appendAudit(
          'dispute_submitted',
          `Disputed ${dispute.field}: ${dispute.reason}`,
          `${dispute.field} ${dispute.oldValue} -> ${dispute.newValue}`,
          `outcome ${dispute.beforeOutcome} -> ${dispute.afterOutcome}`,
        );
      },

      setAuditLogRaw: (entries, backup) =>
        set((s) => ({
          auditLog: entries,
          auditBackupBeforeTamper: backup !== undefined ? backup : s.auditBackupBeforeTamper,
        })),

      restoreAuditBackup: () =>
        set((s) => ({
          auditLog: s.auditBackupBeforeTamper ?? s.auditLog,
          auditBackupBeforeTamper: null,
        })),

      updateLiveConfigAndSchemes: async (config, schemes) => {
        set({
          config: cloneConfig(config),
          schemes: schemes.map((s) => ({ ...s })),
        });
        await get().appendAudit(
          'config_updated',
          'Live scheme parameters updated via Officer Dashboard',
          `incomeLimit:${config.incomeLimitAnnual}, npaCutoff:${config.partnerMaxNpaPct}`,
          `schemes:${schemes.map((s) => `${s.id}@${s.annualRate}%`).join(', ')}`,
        );
      },

      resetLiveConfigAndSchemes: async () => {
        set({
          config: cloneConfig(DEFAULT_CONFIG),
          schemes: DEFAULT_SCHEMES.map((s) => ({ ...s })),
        });
        await get().appendAudit(
          'config_reset',
          'Scheme parameters reset to official and default assumed values',
          `incomeLimit:${DEFAULT_CONFIG.incomeLimitAnnual}`,
          'defaults_restored',
        );
      },

      showToast: (msg) => set({ toastMessage: msg }),
      clearToast: () => set({ toastMessage: null }),

      revokeAndDeleteAll: () => {
        try {
          localStorage.removeItem(STORAGE_KEY);
          localStorage.clear();
        } catch {
          // ignore storage exceptions
        }
        set({
          consent: {
            scopes: {
              income: true,
              category: true,
              location: true,
              education: true,
            },
          },
          profile: { ...INITIAL_PROFILE },
          wizardStep: 0,
          selectedPartnerId: null,
          checkedDocs: {},
          disputes: [],
          auditLog: [],
          auditBackupBeforeTamper: null,
          config: cloneConfig(DEFAULT_CONFIG),
          schemes: DEFAULT_SCHEMES.map((s) => ({ ...s })),
        });
      },
    }),
    {
      name: STORAGE_KEY,
      partialize: (state) => ({
        language: state.language,
        highContrast: state.highContrast,
        largeText: state.largeText,
        tourCompleted: state.tourCompleted,
        consent: state.consent,
        profile: state.profile,
        wizardStep: state.wizardStep,
        selectedPartnerId: state.selectedPartnerId,
        checkedDocs: state.checkedDocs,
        disputes: state.disputes,
        auditLog: state.auditLog,
        auditBackupBeforeTamper: state.auditBackupBeforeTamper,
        config: state.config,
        schemes: state.schemes,
      }),
    },
  ),
);
