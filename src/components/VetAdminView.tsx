import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Heart,
  Loader2,
  LogIn,
  Plus,
  Printer,
  RefreshCw,
  Search,
  ShieldAlert,
  Stethoscope,
  Syringe,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { COMMON_ANTIPULGAS, COMMON_VACCINES, EL_SALVADOR_DEPARTMENTS } from '../data/elSalvador';
import {
  addClinicalHealthLog,
  archiveDuiRecordFirestore,
  clinicIssueDuiRecord,
  createPrintOrder,
  deleteDuiRecordFirestore,
  deletePrintOrderFirestore,
  listClinicDuis,
  listClinicPrintOrders,
  lookupDuiByNumber,
  renewDuiAnnualFirestore,
  restoreDuiRecordFirestore,
  submitClinicApplication,
  updatePrintOrderStatus,
} from '../services/firestoreService';
import {
  DuiFormat,
  FirestoreDuiRecord,
  HealthFrequency,
  HealthRecordCategory,
  PetProfile,
  PrintOrderRecord,
  PrintOrderStatus,
  Sex,
  Species,
} from '../types/pet';
import {
  evaluateDuiValidity,
  formatDateEs,
  formatSalvadorPhone,
  generateDuiNumber,
  isValidSalvadorPhone,
  toIsoDateString,
} from '../utils/petLogic';
import { MemorialCondolencePanel } from './MemorialCondolencePanel';

type VetSubTab = 'pacientes' | 'emitir' | 'impresiones' | 'memorial';

interface VetAdminViewProps {
  localPets: PetProfile[];
}

export const VetAdminView: React.FC<VetAdminViewProps> = ({ localPets }) => {
  const {
    user,
    authReady,
    signingIn,
    isEmbeddedIframe,
    isSuperAdmin,
    clinic,
    isApprovedVet,
    loadingClinic,
    authError,
    authErrorCode,
    signInWithGoogle,
    refreshClinicProfile,
  } = useAuth();

  const [subTab, setSubTab] = useState<VetSubTab>('pacientes');
  const [memorialPreselectDui, setMemorialPreselectDui] = useState<string | null>(null);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [patients, setPatients] = useState<FirestoreDuiRecord[]>([]);
  const [orders, setOrders] = useState<PrintOrderRecord[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Lookup by DUI
  const [searchDui, setSearchDui] = useState('');
  const [foundPatient, setFoundPatient] = useState<FirestoreDuiRecord | null>(null);
  const [searchMsg, setSearchMsg] = useState<string | null>(null);

  // Clinic application form
  const [appClinicName, setAppClinicName] = useState('');
  const [appLicense, setAppLicense] = useState('');
  const [appDept, setAppDept] = useState('La Libertad');
  const [appMuni, setAppMuni] = useState('Santa Tecla');
  const [appPhone, setAppPhone] = useState('');
  const [submittingApp, setSubmittingApp] = useState(false);

  // Issue new DUI form
  const [petName, setPetName] = useState('');
  const [species, setSpecies] = useState<Species>('Perro');
  const [breed, setBreed] = useState('Criollo Salvadoreño');
  const [sex, setSex] = useState<Sex>('Macho');
  const [sterilized, setSterilized] = useState(false);
  const [birthDate, setBirthDate] = useState('2024-01-15');
  const [colorMarkings, setColorMarkings] = useState('');
  const [dept, setDept] = useState('San Salvador');
  const [muni, setMuni] = useState('San Salvador');
  const [ownerName, setOwnerName] = useState('');
  const [ownerWhatsapp, setOwnerWhatsapp] = useState('');
  const [weightKg, setWeightKg] = useState('10');
  const [allergies, setAllergies] = useState('');
  const [duiFormat, setDuiFormat] = useState<DuiFormat>('digital');
  const [issuing, setIssuing] = useState(false);

  // Clinical vaccine modal state
  const [vaccineTarget, setVaccineTarget] = useState<FirestoreDuiRecord | null>(null);
  const [logCategory, setLogCategory] = useState<HealthRecordCategory>('vacuna');
  const [logName, setLogName] = useState(COMMON_VACCINES[0]);
  const [logFreq, setLogFreq] = useState<HealthFrequency>('Anual');
  const [logNotes, setLogNotes] = useState('');

  const canOperatePortal = isApprovedVet || isSuperAdmin;
  const activeClinicId = clinic?.uid || user?.uid || '';
  const activeClinicName = clinic?.clinicName || 'Clínica Verificada HuellaCare';

  const appMunicipalities = useMemo(() => {
    const d = EL_SALVADOR_DEPARTMENTS.find((x) => x.name === appDept);
    return d ? d.municipalities : EL_SALVADOR_DEPARTMENTS[0].municipalities;
  }, [appDept]);

  const issueMunicipalities = useMemo(() => {
    const d = EL_SALVADOR_DEPARTMENTS.find((x) => x.name === dept);
    return d ? d.municipalities : EL_SALVADOR_DEPARTMENTS[0].municipalities;
  }, [dept]);

  const loadPortalData = useCallback(async () => {
    if (!authReady || !user || !canOperatePortal || !activeClinicId) return;
    setLoadingData(true);
    try {
      const [clinicDuis, clinicOrders] = await Promise.all([
        listClinicDuis(activeClinicId),
        listClinicPrintOrders(activeClinicId),
      ]);
      setPatients(clinicDuis);
      setOrders(clinicOrders);
    } catch {
      setFeedback('No se pudieron cargar los pacientes de la clínica.');
    } finally {
      setLoadingData(false);
    }
  }, [authReady, user, canOperatePortal, activeClinicId]);

  useEffect(() => {
    void loadPortalData();
  }, [loadPortalData]);

  const handleApplyClinic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appClinicName.trim() || !isValidSalvadorPhone(appPhone)) {
      setFeedback('Completa el nombre de la clínica y un teléfono válido de 8 dígitos.');
      return;
    }
    setSubmittingApp(true);
    setFeedback(null);
    try {
      await submitClinicApplication({
        clinicName: appClinicName,
        jvpmLicense: appLicense,
        department: appDept,
        municipality: appMuni,
        phone: appPhone,
      });
      await refreshClinicProfile();
      setFeedback('Solicitud enviada. El Super Administrador revisará y aprobará tu clínica.');
    } catch {
      setFeedback('No se pudo enviar la solicitud. Intenta de nuevo.');
    } finally {
      setSubmittingApp(false);
    }
  };

  const handleLookupDui = async (e: React.FormEvent) => {
    e.preventDefault();
    setSearchMsg(null);
    setFoundPatient(null);
    const cleaned = searchDui.trim().toUpperCase();
    if (!/^HC-SV-\d{4}-\d{4}$/.test(cleaned)) {
      setSearchMsg('Usa el formato oficial HC-SV-2026-XXXX.');
      return;
    }
    try {
      const result = await lookupDuiByNumber(cleaned);
      if (!result) {
        setSearchMsg(`No se encontró ningún DUI registrado con el número ${cleaned}.`);
      } else {
        setFoundPatient(result);
      }
    } catch {
      setSearchMsg('Error al consultar el DUI.');
    }
  };

  const handleIssueDui = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!petName.trim() || !ownerName.trim() || !isValidSalvadorPhone(ownerWhatsapp)) {
      setFeedback('Completa el nombre de la mascota, responsable y WhatsApp válido (+503, 8 dígitos).');
      return;
    }

    setIssuing(true);
    try {
      const duiNumber = generateDuiNumber(2026);
      const created = await clinicIssueDuiRecord({
        duiNumber,
        name: petName,
        species,
        breed,
        sex,
        sterilized,
        birthDate,
        colorMarkings,
        department: dept,
        municipality: muni,
        ownerName,
        ownerWhatsapp,
        weightKg: Number.parseFloat(weightKg) || 10,
        allergies,
        medicalNotes: `Emitido por ${activeClinicName}`,
        duiFormat,
        clinicId: activeClinicId,
        clinicName: activeClinicName,
      });

      if (duiFormat === 'impreso') {
        await createPrintOrder({
          duiId: created.duiNumber,
          duiNumber: created.duiNumber,
          petName: created.name,
          ownerUid: '',
          ownerName: created.ownerName,
          ownerWhatsapp: created.ownerWhatsapp,
          department: created.department,
          municipality: created.municipality,
          clinicId: activeClinicId,
          deliveryType: 'retiro_veterinaria',
          notes: `Emitido en clínica ${activeClinicName}`,
        });
      }

      setFeedback(
        `DUI ${created.duiNumber} (${duiFormat === 'impreso' ? 'Impreso' : 'Digital'}) emitido con vigencia anual hasta ${formatDateEs(
          created.expiresAt
        )}.`
      );
      setPetName('');
      setOwnerName('');
      setOwnerWhatsapp('');
      setAllergies('');
      setColorMarkings('');
      await loadPortalData();
      setSubTab('pacientes');
    } catch {
      setFeedback('No se pudo emitir el DUI. Verifica que tu clínica esté aprobada.');
    } finally {
      setIssuing(false);
    }
  };

  const handleRenewPatient = async (record: FirestoreDuiRecord) => {
    setFeedback(null);
    try {
      const { expiresAt } = await renewDuiAnnualFirestore(record.id);
      setFeedback(`Vigencia anual de ${record.name} (${record.duiNumber}) renovada hasta ${formatDateEs(expiresAt)}.`);
      await loadPortalData();
      if (foundPatient?.id === record.id) {
        setFoundPatient({ ...record, expiresAt });
      }
    } catch {
      setFeedback('No se pudo renovar la vigencia.');
    }
  };

  const handleSaveVaccine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vaccineTarget) return;
    try {
      await addClinicalHealthLog({
        duiId: vaccineTarget.id,
        currentCount: vaccineTarget.healthRecordsCount,
        category: logCategory,
        name: logName,
        appliedDate: toIsoDateString(new Date(), false),
        frequency: logFreq,
        notes: logNotes,
        clinicName: activeClinicName,
      });
      setFeedback(`Registro clínico (${logName}) agregado a ${vaccineTarget.name}.`);
      setVaccineTarget(null);
      setLogNotes('');
      await loadPortalData();
    } catch {
      setFeedback('No se pudo guardar el registro clínico.');
    }
  };

  const handleAdvanceOrder = async (order: PrintOrderRecord, next: PrintOrderStatus) => {
    try {
      await updatePrintOrderStatus(order.id, next);
      setFeedback(`Orden ${order.duiNumber} actualizada a "${next}".`);
      await loadPortalData();
    } catch {
      setFeedback('No se pudo actualizar la orden de impresión.');
    }
  };

  const handleArchivePatient = async (record: FirestoreDuiRecord) => {
    setFeedback(null);
    try {
      await archiveDuiRecordFirestore(record.id, 'No renovó vigencia anual');
      setFeedback(`Expediente de ${record.name} (${record.duiNumber}) archivado por no renovación.`);
      await loadPortalData();
    } catch {
      setFeedback('No se pudo archivar el expediente.');
    }
  };

  const handleRestorePatient = async (record: FirestoreDuiRecord) => {
    setFeedback(null);
    try {
      await restoreDuiRecordFirestore(record.id);
      setFeedback(`Expediente de ${record.name} restaurado a activos.`);
      await loadPortalData();
    } catch {
      setFeedback('No se pudo restaurar el expediente.');
    }
  };

  const handleDeletePatient = async (record: FirestoreDuiRecord) => {
    setFeedback(null);
    try {
      await deleteDuiRecordFirestore(record.id);
      setConfirmDeleteKey(null);
      setFeedback(`DUI ${record.duiNumber} eliminado permanentemente.`);
      await loadPortalData();
    } catch {
      setFeedback('Solo el Super Administrador puede eliminar registros permanentemente.');
    }
  };

  const handleDeleteOrder = async (order: PrintOrderRecord) => {
    setFeedback(null);
    try {
      await deletePrintOrderFirestore(order.id);
      setConfirmDeleteKey(null);
      setFeedback('Orden de impresión eliminada.');
      await loadPortalData();
    } catch {
      setFeedback('Solo el Super Administrador puede eliminar órdenes de impresión.');
    }
  };

  // Gate 1: Not authenticated
  if (!authReady || loadingClinic) {
    return (
      <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-600">
        Verificando credenciales de clínica veterinaria...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl bg-white border border-slate-200 p-7 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#1E3A8A]">
          <Stethoscope className="h-6 w-6" />
        </div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">
          Área Administrativa para Veterinarias
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Inicia sesión con tu cuenta de Google institucional para emitir DUIs Digitales o Impresos con vigencia anual, renovar carnets y registrar vacunas certificadas.
        </p>
        {authError && (
          <div
            role="alert"
            className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-3 text-left text-xs font-medium text-red-700 space-y-1"
          >
            <p>{authError}</p>
            {authErrorCode && (
              <p className="font-mono text-[11px] text-red-600/90">
                Código: {authErrorCode}
              </p>
            )}
          </div>
        )}
        <div className="flex flex-col items-center gap-2.5">
          <button
            type="button"
            disabled={signingIn}
            onClick={() => void signInWithGoogle()}
            className="w-full sm:w-auto inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#1E3A8A] px-6 text-sm font-semibold text-white hover:bg-[#172554] transition disabled:opacity-60"
          >
            {signingIn ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogIn className="h-4 w-4" />
            )}
            <span>{signingIn ? 'Conectando con Google...' : 'Ingresar con Google (Veterinaria)'}</span>
          </button>

          {(isEmbeddedIframe || Boolean(authError)) && (
            <a
              href={typeof window !== 'undefined' ? window.location.href : '#/veterinaria'}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
            >
              <ExternalLink className="h-4 w-4 shrink-0 text-[#1E3A8A]" />
              <span>Abrir en pestaña nueva para iniciar sesión</span>
            </a>
          )}
        </div>
      </div>
    );
  }

  // Gate 2: Signed in, pending or suspended or not registered yet
  if (!canOperatePortal) {
    if (clinic?.status === 'pendiente') {
      return (
        <div className="mx-auto max-w-xl rounded-2xl bg-white border border-amber-200 p-7 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-[#B45309]">
            <Clock className="h-6 w-6" />
          </div>
          <h1 className="font-display text-xl font-extrabold text-slate-900">
            Solicitud en revisión
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            La clínica <strong>{clinic.clinicName}</strong> ({clinic.email}) está pendiente de aprobación por el Super Administrador de HuellaCare.
          </p>
          <button
            type="button"
            onClick={() => void refreshClinicProfile()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Comprobar estado</span>
          </button>
        </div>
      );
    }

    if (clinic?.status === 'suspendida') {
      return (
        <div className="mx-auto max-w-xl rounded-2xl bg-white border border-red-200 p-7 text-center space-y-3">
          <ShieldAlert className="mx-auto h-10 w-10 text-red-600" />
          <h1 className="font-display text-xl font-extrabold text-slate-900">
            Acceso veterinario suspendido
          </h1>
          <p className="text-sm text-slate-600">
            Tu clínica <strong>{clinic.clinicName}</strong> se encuentra temporalmente suspendida. Contacta al Super Administrador.
          </p>
        </div>
      );
    }

    // Registration request form
    return (
      <div className="mx-auto max-w-xl rounded-2xl bg-white border border-slate-200 p-6 sm:p-7 space-y-5">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1E3A8A]">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-xl font-extrabold text-slate-900">
              Solicitar acceso como Clínica Veterinaria
            </h1>
            <p className="mt-1 text-xs text-slate-600">
              Cuenta conectada: <strong className="font-mono">{user.email}</strong>. Una vez enviada, el Super Administrador podrá aprobar tu clínica.
            </p>
          </div>
        </div>

        {feedback && (
          <p role="status" className="rounded-xl bg-[#EFF6FF] px-4 py-3 text-xs font-medium text-[#1E3A8A]">
            {feedback}
          </p>
        )}

        <form onSubmit={handleApplyClinic} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="vet-app-name" className="block text-xs font-semibold text-slate-700 mb-1">
                Nombre de la clínica *
              </label>
              <input
                id="vet-app-name"
                type="text"
                required
                maxLength={80}
                value={appClinicName}
                onChange={(e) => setAppClinicName(e.target.value)}
                placeholder="Ej. Clínica Veterinaria San Benito"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="vet-app-jvpm" className="block text-xs font-semibold text-slate-700 mb-1">
                Registro JVPM (Opcional)
              </label>
              <input
                id="vet-app-jvpm"
                type="text"
                maxLength={40}
                value={appLicense}
                onChange={(e) => setAppLicense(e.target.value)}
                placeholder="Ej. JVPM-4521"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm font-mono"
              />
            </div>
            <div>
              <label htmlFor="vet-app-dept" className="block text-xs font-semibold text-slate-700 mb-1">
                Departamento
              </label>
              <select
                id="vet-app-dept"
                value={appDept}
                onChange={(e) => {
                  const next = e.target.value;
                  setAppDept(next);
                  const found = EL_SALVADOR_DEPARTMENTS.find((d) => d.name === next);
                  if (found) setAppMuni(found.municipalities[0]);
                }}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
              >
                {EL_SALVADOR_DEPARTMENTS.map((d) => (
                  <option key={d.name} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="vet-app-muni" className="block text-xs font-semibold text-slate-700 mb-1">
                Municipio
              </label>
              <select
                id="vet-app-muni"
                value={appMuni}
                onChange={(e) => setAppMuni(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
              >
                {appMunicipalities.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="vet-app-phone" className="block text-xs font-semibold text-slate-700 mb-1">
              Teléfono / WhatsApp de la clínica (+503) *
            </label>
            <input
              id="vet-app-phone"
              type="tel"
              required
              value={appPhone}
              onChange={(e) => setAppPhone(e.target.value)}
              placeholder="2245-8900 o 7890-1234"
              className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm font-mono"
            />
          </div>

          <button
            type="submit"
            disabled={submittingApp}
            className="w-full min-h-[46px] rounded-xl bg-[#1E3A8A] text-sm font-semibold text-white hover:bg-[#172554] disabled:opacity-60 transition"
          >
            {submittingApp ? 'Enviando solicitud...' : 'Enviar solicitud de clínica veterinaria'}
          </button>
        </form>
      </div>
    );
  }

  // Gate 3: Approved Veterinary Clinic Dashboard (or Super Admin Preview)
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
            Portal Veterinario · {activeClinicName}
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            <span>{user.email}</span>
            <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
            <span className="font-semibold text-[#047857]">Clínica autorizada</span>
            {clinic?.jvpmLicense && (
              <>
                <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                <span className="font-mono">{clinic.jvpmLicense}</span>
              </>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadPortalData()}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 self-start sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} />
          <span>Actualizar datos</span>
        </button>
      </div>

      {feedback && (
        <div role="status" className="rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] px-4 py-3 text-xs font-semibold text-[#1E3A8A]">
          {feedback}
        </div>
      )}

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-200/70 p-1 w-fit">
        {(
          [
            { id: 'pacientes', label: `Pacientes (${patients.length})` },
            { id: 'emitir', label: 'Emitir DUI Anual' },
            { id: 'impresiones', label: `Impresos (${orders.length})` },
            { id: 'memorial', label: 'Fallecimientos y Condolencias' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`min-h-[40px] rounded-lg px-3.5 text-xs font-semibold transition whitespace-nowrap ${
              subTab === tab.id
                ? 'bg-white text-[#1E3A8A] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Patient Lookup + Clinic Patients */}
      {subTab === 'pacientes' && (
        <div className="space-y-5">
          {/* Quick DUI Verification Search */}
          <form
            onSubmit={handleLookupDui}
            className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col sm:flex-row gap-2.5"
          >
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchDui}
                onChange={(e) => setSearchDui(e.target.value)}
                placeholder="Buscar cualquier paciente por DUI (ej. HC-SV-2026-4821)"
                aria-label="Buscar paciente por número de DUI"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 pl-10 pr-3 text-sm font-mono uppercase"
              />
            </div>
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-[#1E3A8A] px-5 text-xs font-semibold text-white hover:bg-[#172554] whitespace-nowrap"
            >
              Verificar DUI
            </button>
          </form>

          {searchMsg && <p className="text-xs text-slate-600">{searchMsg}</p>}

          {foundPatient && (
            <div className="rounded-2xl bg-[#EFF6FF]/60 border border-[#BFDBFE] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[#1E3A8A]">Resultado de verificación</p>
                  <h2 className="font-display text-lg font-extrabold text-slate-900">
                    {foundPatient.name} · <span className="font-mono text-sm">{foundPatient.duiNumber}</span>
                  </h2>
                  <p className="text-xs text-slate-600">
                    {foundPatient.species} · {foundPatient.breed} · Dueño: {foundPatient.ownerName} ({formatSalvadorPhone(foundPatient.ownerWhatsapp)})
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void handleRenewPatient(foundPatient)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#1E3A8A] px-3.5 text-xs font-semibold text-white hover:bg-[#172554]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Renovar 1 año</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setVaccineTarget(foundPatient)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <Syringe className="h-3.5 w-3.5 text-[#10B981]" />
                    <span>Registrar vacuna</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Clinic Issued Patients List */}
          {patients.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-3">
              <Stethoscope className="mx-auto h-8 w-8 text-slate-300" />
              <p className="font-display text-base font-bold text-slate-900">
                Aún no has emitido DUIs desde esta clínica
              </p>
              <p className="text-xs text-slate-500">
                Emite el primer DUI Digital o Impreso con vigencia anual para tus pacientes.
              </p>
              <button
                type="button"
                onClick={() => setSubTab('emitir')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1E3A8A] px-4 text-xs font-semibold text-white"
              >
                <Plus className="h-4 w-4" />
                <span>Emitir primer DUI</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {patients.map((p) => {
                const val = evaluateDuiValidity(p.expiresAt);
                return (
                  <article
                    key={p.id}
                    className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-xs font-semibold text-[#1E3A8A] tabular-nums">
                          {p.duiNumber} · {p.duiFormat === 'impreso' ? 'Impreso' : 'Digital'}
                        </p>
                        <h3 className="font-display text-lg font-extrabold text-slate-900">
                          {p.name}
                        </h3>
                        <p className="text-xs text-slate-600">
                          {p.species} · {p.breed} · {p.ownerName}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                          val.status === 'vigente'
                            ? 'bg-emerald-50 text-[#047857] border-emerald-200'
                            : val.status === 'por_vencer'
                            ? 'bg-amber-50 text-[#B45309] border-amber-200'
                            : 'bg-red-50 text-[#B91C1C] border-red-200'
                        }`}
                      >
                        {val.shortLabel}
                      </span>
                    </div>

                    <div className="text-xs text-slate-500 flex items-center justify-between pt-1">
                      <span>Vence: <strong className="font-mono text-slate-800">{formatDateEs(p.expiresAt)}</strong></span>
                      <span>Registros salud: <strong className="font-mono">{p.healthRecordsCount}</strong></span>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => void handleRenewPatient(p)}
                        className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                      >
                        <RefreshCw className="h-3.5 w-3.5 text-[#1E3A8A]" />
                        <span>Renovar +1 año</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setVaccineTarget(p)}
                        className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#EFF6FF] px-3 text-xs font-semibold text-[#1E3A8A] hover:bg-[#DBEAFE]"
                      >
                        <Syringe className="h-3.5 w-3.5" />
                        <span>Vacuna</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {p.recordStatus === 'archivado' ? (
                        <button
                          type="button"
                          onClick={() => void handleRestorePatient(p)}
                          className="min-h-[36px] inline-flex items-center gap-1 rounded-xl bg-emerald-50 border border-emerald-200 px-2.5 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"
                        >
                          <ArchiveRestore className="h-3.5 w-3.5" />
                          <span>Restaurar</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleArchivePatient(p)}
                          className="min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Archive className="h-3.5 w-3.5" />
                          <span>Archivar (no renovó)</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setMemorialPreselectDui(p.duiNumber);
                          setSubTab('memorial');
                        }}
                        className="min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-2.5 text-[11px] font-bold text-amber-900 hover:bg-amber-100"
                      >
                        <Heart className="h-3.5 w-3.5" />
                        <span>Fallecimiento</span>
                      </button>

                      {isSuperAdmin &&
                        (confirmDeleteKey === `vet-dui:${p.id}` ? (
                          <div className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-2.5 py-1">
                            <button
                              type="button"
                              onClick={() => void handleDeletePatient(p)}
                              className="text-[11px] font-bold text-red-700 hover:underline"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(null)}
                              className="text-[11px] font-semibold text-slate-600 hover:underline"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(`vet-dui:${p.id}`)}
                            className="min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Eliminar</span>
                          </button>
                        ))}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Clinic Issue New Annual DUI (Digital or Printed) */}
      {subTab === 'emitir' && (
        <form
          onSubmit={handleIssueDui}
          className="rounded-2xl bg-white border border-slate-200 p-6 space-y-5 max-w-2xl"
        >
          <div>
            <h2 className="font-display text-lg font-extrabold text-slate-900">
              Emitir nuevo DUI de Mascota (Vigencia Anual)
            </h2>
            <p className="text-xs text-slate-500">
              Se emitirá con vigencia automática de 12 meses respaldada por {activeClinicName}.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setDuiFormat('digital')}
              className={`min-h-[46px] rounded-xl border px-3 text-xs font-bold transition ${
                duiFormat === 'digital'
                  ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A]'
                  : 'border-slate-200 text-slate-600'
              }`}
            >
              Opción 1: DUI Digital (Interactivo)
            </button>
            <button
              type="button"
              onClick={() => setDuiFormat('impreso')}
              className={`min-h-[46px] rounded-xl border px-3 text-xs font-bold transition ${
                duiFormat === 'impreso'
                  ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A]'
                  : 'border-slate-200 text-slate-600'
              }`}
            >
              Opción 2: DUI Impreso (+ Orden PVC)
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="vet-pet-name" className="block text-xs font-semibold text-slate-700 mb-1">
                Nombre de la mascota *
              </label>
              <input
                id="vet-pet-name"
                type="text"
                required
                value={petName}
                onChange={(e) => setPetName(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="vet-pet-species" className="block text-xs font-semibold text-slate-700 mb-1">
                Especie
              </label>
              <select
                id="vet-pet-species"
                value={species}
                onChange={(e) => setSpecies(e.target.value as Species)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
              >
                <option value="Perro">Perro</option>
                <option value="Gato">Gato</option>
                <option value="Otro">Otro</option>
              </select>
            </div>
            <div>
              <label htmlFor="vet-pet-breed" className="block text-xs font-semibold text-slate-700 mb-1">
                Raza *
              </label>
              <input
                id="vet-pet-breed"
                type="text"
                required
                value={breed}
                onChange={(e) => setBreed(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="vet-pet-birth" className="block text-xs font-semibold text-slate-700 mb-1">
                Fecha de nacimiento
              </label>
              <input
                id="vet-pet-birth"
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="vet-pet-sex" className="block text-xs font-semibold text-slate-700 mb-1">
                Sexo / Esterilizado
              </label>
              <div className="flex gap-2">
                <select
                  id="vet-pet-sex"
                  value={sex}
                  onChange={(e) => setSex(e.target.value as Sex)}
                  className="flex-1 min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                >
                  <option value="Macho">Macho</option>
                  <option value="Hembra">Hembra</option>
                </select>
                <select
                  aria-label="Esterilizado"
                  value={sterilized ? 'si' : 'no'}
                  onChange={(e) => setSterilized(e.target.value === 'si')}
                  className="flex-1 min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                >
                  <option value="no">No esteril.</option>
                  <option value="si">Esterilizado</option>
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="vet-pet-weight" className="block text-xs font-semibold text-slate-700 mb-1">
                Peso (kg)
              </label>
              <input
                id="vet-pet-weight"
                type="number"
                step="0.1"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm font-mono"
              />
            </div>
            <div>
              <label htmlFor="vet-owner-name" className="block text-xs font-semibold text-slate-700 mb-1">
                Nombre del dueño *
              </label>
              <input
                id="vet-owner-name"
                type="text"
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="vet-owner-wa" className="block text-xs font-semibold text-slate-700 mb-1">
                WhatsApp dueño (+503) *
              </label>
              <input
                id="vet-owner-wa"
                type="tel"
                required
                placeholder="7845-1290"
                value={ownerWhatsapp}
                onChange={(e) => setOwnerWhatsapp(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm font-mono"
              />
            </div>
            <div>
              <label htmlFor="vet-dept" className="block text-xs font-semibold text-slate-700 mb-1">
                Departamento
              </label>
              <select
                id="vet-dept"
                value={dept}
                onChange={(e) => {
                  const next = e.target.value;
                  setDept(next);
                  const found = EL_SALVADOR_DEPARTMENTS.find((d) => d.name === next);
                  if (found) setMuni(found.municipalities[0]);
                }}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
              >
                {EL_SALVADOR_DEPARTMENTS.map((d) => (
                  <option key={d.name} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="vet-muni" className="block text-xs font-semibold text-slate-700 mb-1">
                Municipio
              </label>
              <select
                id="vet-muni"
                value={muni}
                onChange={(e) => setMuni(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
              >
                {issueMunicipalities.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="vet-color" className="block text-xs font-semibold text-slate-700 mb-1">
                Color / señas particulares
              </label>
              <input
                id="vet-color"
                type="text"
                value={colorMarkings}
                onChange={(e) => setColorMarkings(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="vet-allergies" className="block text-xs font-semibold text-slate-700 mb-1">
                Alergias críticas
              </label>
              <input
                id="vet-allergies"
                type="text"
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={issuing}
            className="w-full min-h-[46px] rounded-xl bg-[#1E3A8A] text-sm font-semibold text-white hover:bg-[#172554] disabled:opacity-60 transition"
          >
            {issuing ? 'Emitiendo DUI Anual...' : 'Emitir DUI con vigencia de 1 año'}
          </button>
        </form>
      )}

      {/* Tab 3: Clinic Print Orders */}
      {subTab === 'impresiones' && (
        <div className="space-y-3">
          {orders.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
              No hay órdenes de DUI impreso asignadas a esta clínica todavía.
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="font-mono text-xs font-semibold text-[#1E3A8A]">
                    {order.duiNumber} · {order.petName}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Dueño: {order.ownerName} ({formatSalvadorPhone(order.ownerWhatsapp)}) · {order.municipality}, {order.department}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-800 capitalize">
                    {order.status.replace('_', ' ')}
                  </span>
                  {order.status === 'pendiente' && (
                    <button
                      type="button"
                      onClick={() => void handleAdvanceOrder(order, 'en_impresion')}
                      className="min-h-[38px] inline-flex items-center gap-1 rounded-xl bg-[#1E3A8A] px-3 text-xs font-semibold text-white"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      <span>Marcar en impresión</span>
                    </button>
                  )}
                  {order.status === 'en_impresion' && (
                    <button
                      type="button"
                      onClick={() => void handleAdvanceOrder(order, 'entregado')}
                      className="min-h-[38px] inline-flex items-center gap-1 rounded-xl bg-[#10B981] px-3 text-xs font-semibold text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Entregado</span>
                    </button>
                  )}
                  {order.status !== 'entregado' && order.status !== 'archivado' && (
                    <button
                      type="button"
                      onClick={() => void handleAdvanceOrder(order, 'archivado')}
                      className="min-h-[38px] inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <Archive className="h-3.5 w-3.5" />
                      <span>Archivar</span>
                    </button>
                  )}
                  {isSuperAdmin &&
                    (confirmDeleteKey === `vet-order:${order.id}` ? (
                      <div className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-2.5 py-1">
                        <button
                          type="button"
                          onClick={() => void handleDeleteOrder(order)}
                          className="text-xs font-bold text-red-700 hover:underline"
                        >
                          Confirmar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(null)}
                          className="text-xs font-semibold text-slate-600 hover:underline"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(`vet-order:${order.id}`)}
                        className="min-h-[38px] inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Eliminar</span>
                      </button>
                    ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 4: Clinic Memorial & Condolences */}
      {subTab === 'memorial' && (
        <MemorialCondolencePanel
          duis={patients}
          localPets={localPets}
          defaultSenderName={activeClinicName}
          initialSelectedDuiId={memorialPreselectDui}
          canDelete={isSuperAdmin}
          onRecordsChanged={loadPortalData}
        />
      )}

      {/* Clinical Vaccine Modal */}
      {vaccineTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="vet-vax-title"
        >
          <form
            onSubmit={handleSaveVaccine}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <h2 id="vet-vax-title" className="font-display text-lg font-extrabold text-slate-900">
              Registro clínico · {vaccineTarget.name}
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setLogCategory('vacuna');
                  setLogName(COMMON_VACCINES[0]);
                  setLogFreq('Anual');
                }}
                className={`min-h-[40px] rounded-xl border text-xs font-semibold ${
                  logCategory === 'vacuna'
                    ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A]'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                Vacuna
              </button>
              <button
                type="button"
                onClick={() => {
                  setLogCategory('antipulgas');
                  setLogName(COMMON_ANTIPULGAS[0]);
                  setLogFreq('Mensual');
                }}
                className={`min-h-[40px] rounded-xl border text-xs font-semibold ${
                  logCategory === 'antipulgas'
                    ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A]'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                Antipulgas
              </button>
            </div>
            <div>
              <label htmlFor="vet-vax-select" className="block text-xs font-semibold text-slate-700 mb-1">
                Tratamiento
              </label>
              <select
                id="vet-vax-select"
                value={logName}
                onChange={(e) => setLogName(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
              >
                {(logCategory === 'vacuna' ? COMMON_VACCINES : COMMON_ANTIPULGAS).map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="vet-vax-freq" className="block text-xs font-semibold text-slate-700 mb-1">
                Frecuencia
              </label>
              <select
                id="vet-vax-freq"
                value={logFreq}
                onChange={(e) => setLogFreq(e.target.value as HealthFrequency)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
              >
                <option value="Mensual">Mensual</option>
                <option value="Trimestral">Trimestral</option>
                <option value="Anual">Anual</option>
              </select>
            </div>
            <div>
              <label htmlFor="vet-vax-notes" className="block text-xs font-semibold text-slate-700 mb-1">
                Lote / observaciones
              </label>
              <input
                id="vet-vax-notes"
                type="text"
                value={logNotes}
                onChange={(e) => setLogNotes(e.target.value)}
                placeholder="Ej. Lote SV-902, sin reacciones"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setVaccineTarget(null)}
                className="min-h-[42px] rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-600"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="min-h-[42px] rounded-xl bg-[#1E3A8A] px-4 text-xs font-semibold text-white"
              >
                Guardar registro
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
