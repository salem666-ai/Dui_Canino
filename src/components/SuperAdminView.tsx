import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Archive,
  ArchiveRestore,
  Building2,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Heart,
  Loader2,
  LogIn,
  LogOut,
  Plus,
  Printer,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { EL_SALVADOR_DEPARTMENTS } from '../data/elSalvador';
import {
  adminCreateClinic,
  adminDeleteClinic,
  adminUpdateClinicStatus,
  archiveDuiRecordFirestore,
  deleteDuiRecordFirestore,
  deletePrintOrderFirestore,
  listAllClinicsAdmin,
  listAllDuisAdmin,
  listPrintOrdersAdmin,
  renewDuiAnnualFirestore,
  restoreDuiRecordFirestore,
  updatePrintOrderStatus,
} from '../services/firestoreService';
import {
  ClinicRecord,
  ClinicStatus,
  DuiFormat,
  FirestoreDuiRecord,
  PetProfile,
  PrintOrderRecord,
  PrintOrderStatus,
} from '../types/pet';
import {
  evaluateDuiValidity,
  formatDateEs,
  formatSalvadorPhone,
  isValidSalvadorPhone,
  SUPER_ADMIN_EMAIL,
} from '../utils/petLogic';
import { MemorialCondolencePanel } from './MemorialCondolencePanel';

type AdminTab = 'veterinarias' | 'duis' | 'impresos' | 'memorial';
type DuiFormatFilter = 'todos' | DuiFormat;
type ArchiveViewFilter = 'activos' | 'archivados' | 'todos';
type DuiStatusFilter = 'activos' | 'archivados' | 'fallecidos' | 'todos';

interface SuperAdminViewProps {
  localPets: PetProfile[];
}

export const SuperAdminView: React.FC<SuperAdminViewProps> = ({ localPets }) => {
  const navigate = useNavigate();
  const {
    user,
    authReady,
    signingIn,
    isEmbeddedIframe,
    isSuperAdmin,
    authError,
    authErrorCode,
    signInWithGoogle,
    signOutUser,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<AdminTab>('veterinarias');
  const [clinics, setClinics] = useState<ClinicRecord[]>([]);
  const [duis, setDuis] = useState<FirestoreDuiRecord[]>([]);
  const [printOrders, setPrintOrders] = useState<PrintOrderRecord[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [memorialPreselectDui, setMemorialPreselectDui] = useState<string | null>(null);

  // Clinic creation form
  const [showAddClinic, setShowAddClinic] = useState(false);
  const [clinicEmail, setClinicEmail] = useState('');
  const [clinicName, setClinicName] = useState('');
  const [jvpmLicense, setJvpmLicense] = useState('');
  const [department, setDepartment] = useState(EL_SALVADOR_DEPARTMENTS[0].name);
  const [municipality, setMunicipality] = useState(EL_SALVADOR_DEPARTMENTS[0].municipalities[0]);
  const [phone, setPhone] = useState('');
  const [savingClinic, setSavingClinic] = useState(false);

  // Filters
  const [clinicViewFilter, setClinicViewFilter] = useState<ArchiveViewFilter>('activos');
  const [duiFormatFilter, setDuiFormatFilter] = useState<DuiFormatFilter>('todos');
  const [duiStatusFilter, setDuiStatusFilter] = useState<DuiStatusFilter>('activos');
  const [orderViewFilter, setOrderViewFilter] = useState<ArchiveViewFilter>('activos');

  const municipalities = useMemo(() => {
    const found = EL_SALVADOR_DEPARTMENTS.find((d) => d.name === department);
    return found ? found.municipalities : [department];
  }, [department]);

  const loadAdminData = useCallback(async () => {
    if (!isSuperAdmin) return;
    setLoadingData(true);
    setErrorMsg(null);
    try {
      const [clinicList, duiList, orderList] = await Promise.all([
        listAllClinicsAdmin(),
        listAllDuisAdmin(),
        listPrintOrdersAdmin(),
      ]);
      setClinics(clinicList);
      setDuis(duiList);
      setPrintOrders(orderList);
    } catch (err) {
      console.error(err);
      setErrorMsg('No se pudieron cargar los datos administrativos desde Firestore.');
    } finally {
      setLoadingData(false);
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    if (isSuperAdmin) {
      void loadAdminData();
    }
  }, [isSuperAdmin, loadAdminData]);

  const handleDepartmentChange = (nextDept: string) => {
    setDepartment(nextDept);
    const found = EL_SALVADOR_DEPARTMENTS.find((d) => d.name === nextDept);
    setMunicipality(found?.municipalities[0] ?? nextDept);
  };

  const handleCreateClinic = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);

    if (!clinicEmail.trim() || !clinicEmail.includes('@')) {
      setErrorMsg('Ingresa un correo electrónico válido para la clínica veterinaria.');
      return;
    }
    if (!clinicName.trim()) {
      setErrorMsg('Ingresa el nombre de la clínica veterinaria.');
      return;
    }
    if (!isValidSalvadorPhone(phone)) {
      setErrorMsg('Ingresa un teléfono salvadoreño válido de 8 dígitos.');
      return;
    }

    setSavingClinic(true);
    try {
      await adminCreateClinic({
        email: clinicEmail.trim().toLowerCase(),
        clinicName: clinicName.trim(),
        jvpmLicense: jvpmLicense.trim(),
        department,
        municipality,
        phone,
        status: 'aprobada',
      });
      setClinicEmail('');
      setClinicName('');
      setJvpmLicense('');
      setPhone('');
      setShowAddClinic(false);
      setFeedback('Clínica veterinaria pre-autorizada y aprobada correctamente.');
      await loadAdminData();
    } catch (err) {
      console.error(err);
      setErrorMsg('No se pudo registrar la veterinaria.');
    } finally {
      setSavingClinic(false);
    }
  };

  const handleClinicStatus = async (
    clinicId: string,
    nextStatus: ClinicStatus,
    archiveReason?: string
  ) => {
    setBusyId(clinicId);
    setErrorMsg(null);
    setFeedback(null);
    try {
      await adminUpdateClinicStatus(clinicId, nextStatus, archiveReason);
      setClinics((prev) =>
        prev.map((c) =>
          c.id === clinicId
            ? {
                ...c,
                status: nextStatus,
                archiveReason: nextStatus === 'archivada' ? archiveReason || 'No renovó membresía anual' : '',
              }
            : c
        )
      );
      setFeedback(
        nextStatus === 'aprobada'
          ? 'Veterinaria aprobada / restaurada.'
          : nextStatus === 'archivada'
          ? 'Veterinaria archivada por no renovación.'
          : 'Veterinaria suspendida.'
      );
    } catch (err) {
      console.error(err);
      setErrorMsg('Error al actualizar el estado de la veterinaria.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteClinic = async (clinicId: string) => {
    setBusyId(clinicId);
    setErrorMsg(null);
    setFeedback(null);
    try {
      await adminDeleteClinic(clinicId);
      setClinics((prev) => prev.filter((c) => c.id !== clinicId));
      setConfirmDeleteKey(null);
      setFeedback('Registro de veterinaria eliminado permanentemente.');
    } catch (err) {
      console.error(err);
      setErrorMsg('No se pudo eliminar la veterinaria.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRenewDui = async (dui: FirestoreDuiRecord) => {
    setBusyId(dui.id);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const { issuedAt, expiresAt } = await renewDuiAnnualFirestore(dui.id);
      if (dui.recordStatus === 'archivado') {
        await restoreDuiRecordFirestore(dui.id);
      }
      setDuis((prev) =>
        prev.map((item) =>
          item.id === dui.id
            ? { ...item, issuedAt, expiresAt, recordStatus: 'activo', archiveReason: '' }
            : item
        )
      );
      setFeedback(`Vigencia anual de ${dui.name} renovada hasta ${formatDateEs(expiresAt)}.`);
    } catch (err) {
      console.error(err);
      setErrorMsg('No se pudo renovar la vigencia anual del DUI.');
    } finally {
      setBusyId(null);
    }
  };

  const handleArchiveDui = async (dui: FirestoreDuiRecord) => {
    setBusyId(dui.id);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const { archivedAt, archiveReason } = await archiveDuiRecordFirestore(
        dui.id,
        'No renovó vigencia anual'
      );
      setDuis((prev) =>
        prev.map((item) =>
          item.id === dui.id
            ? { ...item, recordStatus: 'archivado', archivedAt, archiveReason, isLost: false }
            : item
        )
      );
      setFeedback(`DUI de ${dui.name} archivado por no renovación.`);
    } catch (err) {
      console.error(err);
      setErrorMsg('No se pudo archivar el DUI.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRestoreDui = async (dui: FirestoreDuiRecord) => {
    setBusyId(dui.id);
    setErrorMsg(null);
    setFeedback(null);
    try {
      await restoreDuiRecordFirestore(dui.id);
      setDuis((prev) =>
        prev.map((item) =>
          item.id === dui.id
            ? { ...item, recordStatus: 'activo', archivedAt: '', archiveReason: '' }
            : item
        )
      );
      setFeedback(`DUI de ${dui.name} restaurado a activos.`);
    } catch (err) {
      console.error(err);
      setErrorMsg('No se pudo restaurar el DUI.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteDui = async (dui: FirestoreDuiRecord) => {
    setBusyId(dui.id);
    setErrorMsg(null);
    setFeedback(null);
    try {
      await deleteDuiRecordFirestore(dui.id);
      setDuis((prev) => prev.filter((item) => item.id !== dui.id));
      setConfirmDeleteKey(null);
      setFeedback(`DUI ${dui.duiNumber} (${dui.name}) eliminado permanentemente.`);
    } catch (err) {
      console.error(err);
      setErrorMsg('No se pudo eliminar el DUI.');
    } finally {
      setBusyId(null);
    }
  };

  const handleOrderStatus = async (
    orderId: string,
    status: PrintOrderStatus,
    archiveReason?: string
  ) => {
    setBusyId(orderId);
    setErrorMsg(null);
    setFeedback(null);
    try {
      await updatePrintOrderStatus(orderId, status, archiveReason);
      setPrintOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status,
                archiveReason:
                  status === 'archivado' ? archiveReason || 'No renovó vigencia anual' : '',
              }
            : o
        )
      );
      setFeedback(
        status === 'archivado'
          ? 'Orden de impresión archivada.'
          : 'Estado de orden de impresión actualizado.'
      );
    } catch (err) {
      console.error(err);
      setErrorMsg('No se pudo actualizar la orden de impresión.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    setBusyId(orderId);
    setErrorMsg(null);
    setFeedback(null);
    try {
      await deletePrintOrderFirestore(orderId);
      setPrintOrders((prev) => prev.filter((o) => o.id !== orderId));
      setConfirmDeleteKey(null);
      setFeedback('Orden de impresión eliminada permanentemente.');
    } catch (err) {
      console.error(err);
      setErrorMsg('No se pudo eliminar la orden de impresión.');
    } finally {
      setBusyId(null);
    }
  };

  const filteredClinics = useMemo(() => {
    if (clinicViewFilter === 'todos') return clinics;
    if (clinicViewFilter === 'archivados') {
      return clinics.filter((c) => c.status === 'archivada');
    }
    return clinics.filter((c) => c.status !== 'archivada');
  }, [clinics, clinicViewFilter]);

  const filteredDuis = useMemo(() => {
    return duis.filter((d) => {
      const recStatus = d.recordStatus ?? 'activo';
      if (duiStatusFilter === 'activos' && recStatus !== 'activo') return false;
      if (duiStatusFilter === 'archivados' && recStatus !== 'archivado') return false;
      if (duiStatusFilter === 'fallecidos' && recStatus !== 'fallecido') return false;
      if (duiFormatFilter !== 'todos' && d.duiFormat !== duiFormatFilter) return false;
      return true;
    });
  }, [duis, duiStatusFilter, duiFormatFilter]);

  const filteredOrders = useMemo(() => {
    if (orderViewFilter === 'todos') return printOrders;
    if (orderViewFilter === 'archivados') {
      return printOrders.filter((o) => o.status === 'archivado');
    }
    return printOrders.filter((o) => o.status !== 'archivado');
  }, [printOrders, orderViewFilter]);

  const approvedClinicsCount = clinics.filter((c) => c.status === 'aprobada').length;
  const archivedClinicsCount = clinics.filter((c) => c.status === 'archivada').length;
  const activeDuisCount = duis.filter((d) => (d.recordStatus ?? 'activo') === 'activo').length;
  const archivedDuisCount = duis.filter((d) => d.recordStatus === 'archivado').length;
  const deceasedCount = duis.filter((d) => d.recordStatus === 'fallecido').length;
  const pendingOrdersCount = printOrders.filter(
    (o) => o.status === 'pendiente' || o.status === 'en_impresion'
  ).length;

  if (!authReady) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500 gap-2">
        <Loader2 className="h-5 w-5 animate-spin" />
        <span className="text-sm font-medium">Verificando credenciales...</span>
      </div>
    );
  }

  // Gate 1: Not signed in
  if (!user) {
    return (
      <div className="mx-auto max-w-xl py-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#1E3A8A] text-white shrink-0">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                Panel de Super Administrador
              </h1>
              <p className="text-sm text-slate-600">
                Gobierno global de veterinarias, vigencias anuales, archivo y memorial de mascotas.
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm text-slate-700 space-y-1.5">
            <p className="font-semibold text-slate-900">Validación estricta por correo</p>
            <p className="text-xs sm:text-sm text-slate-600">
              Este acceso está protegido en servidor y cliente exclusivamente para la cuenta
              verificada{' '}
              <span className="font-mono font-bold text-[#1E3A8A]">{SUPER_ADMIN_EMAIL}</span>.
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-3 text-xs font-medium text-red-700 space-y-1"
            >
              <p>{authError}</p>
              {authErrorCode && (
                <p className="font-mono text-[11px] text-red-600/90">
                  Código: {authErrorCode}
                </p>
              )}
            </div>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={signingIn}
              onClick={() => void signInWithGoogle()}
              className="w-full inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#1E3A8A] px-5 py-3 text-sm font-bold text-white hover:bg-[#172554] transition disabled:opacity-60"
            >
              {signingIn ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogIn className="h-4 w-4" />
              )}
              <span>
                {signingIn
                  ? 'Conectando con Google...'
                  : `Iniciar sesión con Google (${SUPER_ADMIN_EMAIL})`}
              </span>
            </button>

            {(isEmbeddedIframe || Boolean(authError)) && (
              <a
                href={typeof window !== 'undefined' ? window.location.href : '#/admin'}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
              >
                <ExternalLink className="h-4 w-4 shrink-0 text-[#1E3A8A]" />
                <span>Abrir en pestaña nueva para iniciar sesión sin bloqueos</span>
              </a>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Gate 2: Signed in, but NOT the authorized Super Admin email
  if (!isSuperAdmin) {
    return (
      <div className="mx-auto max-w-xl py-4">
        <div className="rounded-2xl bg-white border border-red-200 p-6 sm:p-8 shadow-sm space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600 shrink-0">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display text-xl font-extrabold text-slate-900">
                Acceso restringido
              </h1>
              <p className="text-sm text-slate-600">
                Tu cuenta no tiene permisos de Super Administrador.
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs sm:text-sm text-slate-700 space-y-1">
            <p>
              Sesión actual:{' '}
              <span className="font-mono font-semibold text-slate-900">{user.email}</span>
            </p>
            <p>
              Cuenta autorizada:{' '}
              <span className="font-mono font-semibold text-[#1E3A8A]">{SUPER_ADMIN_EMAIL}</span>
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#1E3A8A] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#172554] transition"
            >
              <LogOut className="h-4 w-4" />
              <span>Cambiar de cuenta Google</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/veterinaria')}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              <Building2 className="h-4 w-4" />
              <span>Ir a Portal Veterinarias</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Gate 3: Verified Super Admin Workspace
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              Super Admin Verificado
            </span>
            <span className="font-mono text-xs text-slate-500">{user.email}</span>
          </div>
          <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Administración General HuellaCare
          </h1>
          <p className="text-sm text-slate-600">
            Control de veterinarias, registro de DUIs anuales, archivo, bajas y tarjetas de condolencias.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadAdminData()}
            disabled={loadingData}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loadingData ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>
          <button
            type="button"
            onClick={() => void signOutUser()}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <LogOut className="h-4 w-4" />
            <span>Salir</span>
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <p className="text-xs font-semibold text-slate-500">Veterinarias</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-slate-900 tabular-nums">
            {approvedClinicsCount}
            <span className="ml-1.5 text-xs font-semibold text-slate-500">activas</span>
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {archivedClinicsCount} archivada{archivedClinicsCount === 1 ? '' : 's'}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <p className="text-xs font-semibold text-slate-500">DUIs Activos</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#1E3A8A] tabular-nums">
            {activeDuisCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {archivedDuisCount} archivado{archivedDuisCount === 1 ? '' : 's'}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <p className="text-xs font-semibold text-slate-500">Órdenes Impresas</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-slate-900 tabular-nums">
            {pendingOrdersCount}
            <span className="ml-1.5 text-xs font-semibold text-slate-500">en proceso</span>
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {printOrders.length} totales
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-amber-200/80 p-4">
          <p className="text-xs font-semibold text-amber-800">Memorial / Fallecidos</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-slate-900 tabular-nums">
            {deceasedCount}
          </p>
          <p className="mt-1 text-xs text-amber-800">Tarjetas de condolencias</p>
        </div>
      </div>

      {/* Feedback & Errors */}
      {feedback && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-medium text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-medium text-red-700">
          {errorMsg}
        </div>
      )}

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('veterinarias')}
          className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
            activeTab === 'veterinarias'
              ? 'bg-[#1E3A8A] text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Building2 className="h-4 w-4" />
          <span>Veterinarias ({clinics.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('duis')}
          className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
            activeTab === 'duis'
              ? 'bg-[#1E3A8A] text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <CreditCard className="h-4 w-4" />
          <span>Registro de DUIs ({duis.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('impresos')}
          className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
            activeTab === 'impresos'
              ? 'bg-[#1E3A8A] text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Printer className="h-4 w-4" />
          <span>Órdenes Impresas ({printOrders.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('memorial')}
          className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
            activeTab === 'memorial'
              ? 'bg-[#1E3A8A] text-white'
              : 'bg-white border border-amber-200 text-amber-900 hover:bg-amber-50'
          }`}
        >
          <Heart className="h-4 w-4" />
          <span>Fallecimientos y Condolencias ({deceasedCount})</span>
        </button>
      </div>

      {/* TAB 1: VETERINARIAS */}
      {activeTab === 'veterinarias' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Clínicas Veterinarias
              </h2>
              <p className="text-xs text-slate-600">
                Aprueba, archiva clínicas que no renovaron o elimina registros.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1">
                {(['activos', 'archivados', 'todos'] as ArchiveViewFilter[]).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setClinicViewFilter(f)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-bold capitalize transition ${
                      clinicViewFilter === f
                        ? 'bg-[#1E3A8A] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {f === 'activos' ? 'Activas' : f === 'archivados' ? 'Archivadas' : 'Todas'}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setShowAddClinic((prev) => !prev)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#1E3A8A] px-4 py-2 text-xs font-bold text-white hover:bg-[#172554] transition"
              >
                <Plus className="h-4 w-4" />
                <span>{showAddClinic ? 'Cerrar formulario' : 'Pre-autorizar veterinaria'}</span>
              </button>
            </div>
          </div>

          {showAddClinic && (
            <form
              onSubmit={(e) => void handleCreateClinic(e)}
              className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-sm"
            >
              <h3 className="text-sm font-bold text-slate-900">
                Registrar clínica veterinaria (Aprobación inmediata)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Correo Google de la clínica *
                  </label>
                  <input
                    type="email"
                    required
                    value={clinicEmail}
                    onChange={(e) => setClinicEmail(e.target.value)}
                    placeholder="clinica@gmail.com"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nombre de la clínica *
                  </label>
                  <input
                    type="text"
                    required
                    value={clinicName}
                    onChange={(e) => setClinicName(e.target.value)}
                    placeholder="Veterinaria San Francisco"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    JVPM / Registro profesional
                  </label>
                  <input
                    type="text"
                    value={jvpmLicense}
                    onChange={(e) => setJvpmLicense(e.target.value)}
                    placeholder="JVPM-1234"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Departamento
                  </label>
                  <select
                    value={department}
                    onChange={(e) => handleDepartmentChange(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none"
                  >
                    {EL_SALVADOR_DEPARTMENTS.map((dept) => (
                      <option key={dept.name} value={dept.name}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Municipio
                  </label>
                  <select
                    value={municipality}
                    onChange={(e) => setMunicipality(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none"
                  >
                    {municipalities.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Teléfono / WhatsApp (+503) *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="7845-1290"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddClinic(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingClinic}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {savingClinic && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Guardar y aprobar clínica</span>
                </button>
              </div>
            </form>
          )}

          {filteredClinics.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
              No hay clínicas veterinarias en esta vista.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredClinics.map((c) => {
                const isBusy = busyId === c.id;
                const deleteKey = `clinic:${c.id}`;
                const badgeClass =
                  c.status === 'aprobada'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : c.status === 'pendiente'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : c.status === 'archivada'
                    ? 'bg-slate-100 text-slate-700 border-slate-300'
                    : 'bg-red-50 text-red-700 border-red-200';
                return (
                  <div
                    key={c.id}
                    className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-base font-bold text-slate-900">
                          {c.clinicName}
                        </h3>
                        <span
                          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase ${badgeClass}`}
                        >
                          {c.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        <span className="font-mono">{c.email}</span>
                        {c.jvpmLicense ? ` · ${c.jvpmLicense}` : ''}
                      </p>
                      <p className="text-xs text-slate-500">
                        {c.municipality}, {c.department} · {formatSalvadorPhone(c.phone)}
                      </p>
                      {c.status === 'archivada' && c.archiveReason && (
                        <p className="text-xs font-medium text-slate-600">
                          Motivo de archivo: {c.archiveReason}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {c.status !== 'aprobada' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleClinicStatus(c.id, 'aprobada')}
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          {c.status === 'archivada' ? (
                            <ArchiveRestore className="h-3.5 w-3.5" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                          <span>{c.status === 'archivada' ? 'Restaurar' : 'Aprobar'}</span>
                        </button>
                      )}
                      {c.status !== 'suspendida' && c.status !== 'archivada' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleClinicStatus(c.id, 'suspendida')}
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span>Suspender</span>
                        </button>
                      )}
                      {c.status !== 'archivada' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void handleClinicStatus(
                              c.id,
                              'archivada',
                              'No renovó membresía anual'
                            )
                          }
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                        >
                          <Archive className="h-3.5 w-3.5" />
                          <span>Archivar</span>
                        </button>
                      )}
                      {confirmDeleteKey === deleteKey ? (
                        <div className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDeleteClinic(c.id)}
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
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteKey(deleteKey)}
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                          aria-label={`Eliminar ${c.clinicName}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Eliminar</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: REGISTRO DE DUIS */}
      {activeTab === 'duis' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Registro Nacional de DUIs Anuales
              </h2>
              <p className="text-xs text-slate-600">
                Renueva vigencias, archiva DUIs que no renovaron, registra fallecimientos o elimina registros.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1">
                {(['activos', 'archivados', 'fallecidos', 'todos'] as DuiStatusFilter[]).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setDuiStatusFilter(st)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-bold capitalize transition ${
                        duiStatusFilter === st
                          ? 'bg-[#1E3A8A] text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {st}
                    </button>
                  )
                )}
              </div>

              <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1">
                {(['todos', 'digital', 'impreso'] as DuiFormatFilter[]).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setDuiFormatFilter(opt)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-bold capitalize transition ${
                      duiFormatFilter === opt
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt === 'todos' ? 'Formato: Todos' : opt === 'digital' ? 'Digital' : 'Impreso'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {filteredDuis.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
              No hay DUIs registrados bajo este filtro.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredDuis.map((d) => {
                const recStatus = d.recordStatus ?? 'activo';
                const validity = evaluateDuiValidity(d.expiresAt);
                const deleteKey = `dui:${d.id}`;
                const isBusy = busyId === d.id;
                const validityStyle =
                  recStatus === 'fallecido'
                    ? 'bg-amber-50 text-amber-900 border-amber-200'
                    : recStatus === 'archivado'
                    ? 'bg-slate-100 text-slate-700 border-slate-300'
                    : validity.status === 'vigente'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : validity.status === 'por_vencer'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-red-50 text-red-700 border-red-200';
                return (
                  <div
                    key={d.id}
                    className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#1E3A8A] tabular-nums">
                          {d.duiNumber}
                        </span>
                        <span className="font-display text-base font-bold text-slate-900">
                          {d.name}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                          {d.duiFormat === 'impreso' ? (
                            <>
                              <Printer className="h-3 w-3" />
                              Impreso
                            </>
                          ) : (
                            <>
                              <Smartphone className="h-3 w-3" />
                              Digital
                            </>
                          )}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold ${validityStyle}`}
                        >
                          {recStatus === 'fallecido'
                            ? 'Memorial · Fallecido'
                            : recStatus === 'archivado'
                            ? 'Archivado (no renovó)'
                            : validity.label}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        {d.species} ({d.breed}) · Dueño:{' '}
                        <span className="font-semibold">{d.ownerName}</span> (
                        {formatSalvadorPhone(d.ownerWhatsapp)})
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        Emisión: {formatDateEs(d.issuedAt)} · Vence: {formatDateEs(d.expiresAt)} ·{' '}
                        {d.issuedByClinicName || 'Registro directo'}
                      </p>
                      {recStatus === 'archivado' && d.archiveReason && (
                        <p className="text-xs text-slate-600">
                          Motivo: {d.archiveReason}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {recStatus !== 'fallecido' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleRenewDui(d)}
                          className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-[#1E3A8A] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#172554] transition disabled:opacity-50"
                        >
                          <RefreshCw className={`h-3.5 w-3.5 ${isBusy ? 'animate-spin' : ''}`} />
                          <span>Renovar +1 año</span>
                        </button>
                      )}

                      {recStatus === 'archivado' ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleRestoreDui(d)}
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          <ArchiveRestore className="h-3.5 w-3.5" />
                          <span>Restaurar</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleArchiveDui(d)}
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                        >
                          <Archive className="h-3.5 w-3.5" />
                          <span>Archivar (no renovó)</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setMemorialPreselectDui(d.duiNumber);
                          setActiveTab('memorial');
                        }}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100"
                      >
                        <Heart className="h-3.5 w-3.5" />
                        <span>{recStatus === 'fallecido' ? 'Condolencias' : 'Fallecimiento'}</span>
                      </button>

                      {confirmDeleteKey === deleteKey ? (
                        <div className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDeleteDui(d)}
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
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteKey(deleteKey)}
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Eliminar</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ÓRDENES DE IMPRESIÓN */}
      {activeTab === 'impresos' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Órdenes de DUI Impreso (PVC CR80)
              </h2>
              <p className="text-xs text-slate-600">
                Gestiona impresión, archiva órdenes sin renovación o elimina registros.
              </p>
            </div>
            <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1">
              {(['activos', 'archivados', 'todos'] as ArchiveViewFilter[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setOrderViewFilter(f)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-bold capitalize transition ${
                    orderViewFilter === f
                      ? 'bg-[#1E3A8A] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {f === 'activos' ? 'Activas' : f === 'archivados' ? 'Archivadas' : 'Todas'}
                </button>
              ))}
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
              No hay solicitudes de DUI Impreso en esta vista.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((order) => {
                const isBusy = busyId === order.id;
                const deleteKey = `order:${order.id}`;
                return (
                  <div
                    key={order.id}
                    className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#1E3A8A] tabular-nums">
                          {order.duiNumber}
                        </span>
                        <span className="font-display text-base font-bold text-slate-900">
                          {order.petName}
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                          {order.deliveryType === 'envio_domicilio'
                            ? 'Envío a domicilio'
                            : 'Retiro en veterinaria'}
                        </span>
                        {order.status === 'archivado' && (
                          <span className="rounded-md bg-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                            Archivada
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600">
                        Dueño: {order.ownerName} ({formatSalvadorPhone(order.ownerWhatsapp)}) ·{' '}
                        {order.municipality}, {order.department}
                      </p>
                      {order.notes && (
                        <p className="text-xs text-slate-500">Nota: {order.notes}</p>
                      )}
                      {order.status === 'archivado' && order.archiveReason && (
                        <p className="text-xs text-slate-600">
                          Motivo: {order.archiveReason}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {(
                        [
                          { key: 'pendiente', label: 'Pendiente' },
                          { key: 'en_impresion', label: 'En impresión' },
                          { key: 'entregado', label: 'Entregado' },
                        ] as { key: PrintOrderStatus; label: string }[]
                      ).map((st) => (
                        <button
                          key={st.key}
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleOrderStatus(order.id, st.key, '')}
                          className={`min-h-[36px] rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                            order.status === st.key
                              ? st.key === 'entregado'
                                ? 'bg-emerald-600 text-white'
                                : st.key === 'en_impresion'
                                ? 'bg-amber-500 text-white'
                                : 'bg-[#1E3A8A] text-white'
                              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {st.label}
                        </button>
                      ))}

                      {order.status !== 'archivado' ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void handleOrderStatus(
                              order.id,
                              'archivado',
                              'No renovó vigencia anual'
                            )
                          }
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                        >
                          <Archive className="h-3.5 w-3.5" />
                          <span>Archivar</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleOrderStatus(order.id, 'pendiente', '')}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          <ArchiveRestore className="h-3.5 w-3.5" />
                          <span>Restaurar</span>
                        </button>
                      )}

                      {confirmDeleteKey === deleteKey ? (
                        <div className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDeleteOrder(order.id)}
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
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteKey(deleteKey)}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Eliminar</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: MEMORIAL / FALLECIMIENTOS Y CONDOLENCIAS */}
      {activeTab === 'memorial' && (
        <MemorialCondolencePanel
          duis={duis}
          localPets={localPets}
          defaultSenderName="Familia HuellaCare El Salvador"
          initialSelectedDuiId={memorialPreselectDui}
          canDelete={true}
          onRecordsChanged={loadAdminData}
        />
      )}
    </div>
  );
};
