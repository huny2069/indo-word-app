import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Shield,
  ShieldAlert,
  RefreshCw,
  Download,
  Trash2,
  Users,
  Activity,
  Globe,
  Clock,
  Search,
  Server,
  Cloud,
  Copy,
  FileSpreadsheet,
  FileJson,
  BarChart3,
  Sparkles,
  X,
  HardDrive,
  ExternalLink
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  DEFAULT_ADMIN_KEY,
  GOOGLE_APPS_SCRIPT_TEMPLATE,
  isAdminUser
} from '../config/logConfig';
import {
  ACTION_META,
  clearLocalActivityLogs,
  exportLogsToCSV,
  exportLogsToJSON,
  fetchUnifiedLogs,
  flushPendingLogs,
  formatKstTimestamp,
  getConfiguredLogSettings,
  getGeoIpInfo,
  getPendingLogsCount,
  importActivityLogsToLocal,
  saveConfiguredLogSettings,
  testGoogleScriptConnection,
  testPcServerConnection
} from '../utils/activityLogger';
import {
  ACTIVITY_LOGS_BACKUP_FILE,
  downloadBackupFromDrive,
  searchBackupFile,
  uploadBackupToDrive
} from '../api/driveApi';

const DATE_RANGES = [
  { id: 'ALL', label: '전체 기간' },
  { id: 'TODAY', label: '오늘 (24시간)' },
  { id: '7D', label: '최근 7일' },
  { id: '30D', label: '최근 30일' }
];

const AdminStats = () => {
  const { user } = useAuth();
  const authorized = isAdminUser(user);

  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'timeline' | 'server' | 'backup'
  const [logs, setLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [myGeo, setMyGeo] = useState(null);

  const [sourcesStatus, setSourcesStatus] = useState({
    cloudServer: { connected: false, total: 0, error: '' },
    pcServer: { connected: false, url: '', total: 0, diskPath: '', tunnelUrl: '' },
    googleSheets: { connected: false, url: '', total: 0 },
    supabase: { connected: false, total: 0 },
    localBrowser: { total: 0, pending: 0 }
  });
  const [discoveredInfo, setDiscoveredInfo] = useState({
    discoveredPcUrl: '',
    discoveredGoogleUrl: '',
    updatedAt: ''
  });

  // 전역 기간 필터 (개요 KPI·차트·국가·사용자·타임라인에 동시 적용)
  const [dateRangeFilter, setDateRangeFilter] = useState('ALL');
  // 타임라인 전용 필터
  const [searchQuery, setSearchQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [selectedUserFilter, setSelectedUserFilter] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(150);

  // 서버 설정 입력 상태
  const initialCfg = useMemo(() => getConfiguredLogSettings(), []);
  const [pcServerUrlInput, setPcServerUrlInput] = useState(initialCfg.pcServerUrl || '');
  const [googleScriptUrlInput, setGoogleScriptUrlInput] = useState(initialCfg.googleScriptUrl || '');
  const [adminKeyInput, setAdminKeyInput] = useState(initialCfg.adminKey || DEFAULT_ADMIN_KEY);
  const [showAppsScriptGuide, setShowAppsScriptGuide] = useState(false);
  const [serverTestMsg, setServerTestMsg] = useState('');
  const [isDriveBusy, setIsDriveBusy] = useState(false);

  const loadAllLogs = useCallback(async (forceDiscovery = false, silent = false) => {
    if (!silent) setIsLoading(true);
    try {
      const [unified, geo] = await Promise.all([
        fetchUnifiedLogs(forceDiscovery),
        getGeoIpInfo()
      ]);
      setLogs(unified.logs || []);
      setSourcesStatus(unified.sourcesStatus);
      setDiscoveredInfo(unified.discovered || {});
      setMyGeo(geo);
    } catch (err) {
      console.error('[중앙 통계] 데이터 조회 오류:', err);
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authorized) return;
    loadAllLogs(true, false);
  }, [authorized, loadAllLogs]);

  useEffect(() => {
    if (!authorized) return;
    const onNewLocalLog = () => loadAllLogs(false, true);
    window.addEventListener('inko_activity_logged', onNewLocalLog);

    let timer = null;
    if (autoRefresh) {
      timer = setInterval(() => {
        loadAllLogs(false, true);
      }, 15000);
    }
    return () => {
      window.removeEventListener('inko_activity_logged', onNewLocalLog);
      if (timer) clearInterval(timer);
    };
  }, [authorized, autoRefresh, loadAllLogs]);

  // 기간 필터가 적용된 기본 로그 집합 (모든 KPI·차트·집계에 일관 적용)
  const rangedLogs = useMemo(() => {
    if (dateRangeFilter === 'ALL') return logs;
    const now = Date.now();
    const limitMs =
      dateRangeFilter === 'TODAY'
        ? 24 * 60 * 60 * 1000
        : dateRangeFilter === '7D'
          ? 7 * 24 * 60 * 60 * 1000
          : 30 * 24 * 60 * 60 * 1000;
    return logs.filter((l) => {
      if (!l.created_at) return false;
      return now - new Date(l.created_at).getTime() <= limitMs;
    });
  }, [logs, dateRangeFilter]);

  // 통합 KPI, 최근 7일 추이, 기능별 비중, 국가별(코드 기준 정규화), 사용자별 집계
  const analytics = useMemo(() => {
    const userMap = new Map();
    const countryMap = new Map();
    const actionCatMap = new Map();
    const uniqueIps = new Set();
    const todayUsers = new Set();

    let loginCount = 0;
    let aiActionCount = 0;
    let studyActionCount = 0;
    let totalTokens = 0;
    let totalCostUsd = 0;

    const todayStr = formatKstTimestamp(new Date()).slice(0, 10);

    // 최근 7일 일별 집계 슬롯 초기화
    const dailySlots = [];
    const dailyMap = new Map();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const dateKey = formatKstTimestamp(d).slice(0, 10);
      const slot = { date: dateKey, shortLabel: dateKey.slice(5), actions: 0, users: new Set() };
      dailySlots.push(slot);
      dailyMap.set(dateKey, slot);
    }

    for (const l of rangedLogs) {
      const uKey = l.email || l.user_id || l.ip || 'anonymous';
      const kstTime = l.kst_time || formatKstTimestamp(l.created_at || new Date());
      const dateKey = kstTime.slice(0, 10);

      if (l.ip && l.ip !== 'unknown') uniqueIps.add(l.ip);
      if (l.action_type === 'LOGIN') loginCount++;
      if (dateKey === todayStr) todayUsers.add(uKey);

      const cat = ACTION_META[l.action_type]?.category || 'other';
      if (cat === 'ai') aiActionCount++;
      if (cat === 'study') studyActionCount++;

      totalTokens += Number(l.tokens_used || 0);
      totalCostUsd += Number(l.cost_usd || 0);

      // 최근 7일 일별 집계
      const dSlot = dailyMap.get(dateKey);
      if (dSlot) {
        dSlot.actions++;
        dSlot.users.add(uKey);
      }

      // 기능(행동)별 집계
      const actLabel = l.action_label || ACTION_META[l.action_type]?.label || l.action_type || '기타 활동';
      const actEntry = actionCatMap.get(actLabel) || {
        label: actLabel,
        count: 0,
        color: ACTION_META[l.action_type]?.color || '#475569',
        bg: ACTION_META[l.action_type]?.bg || '#f1f5f9'
      };
      actEntry.count++;
      actionCatMap.set(actLabel, actEntry);

      // 국가 집계 (정규화된 country_code 기준 병합 → 깨진 한글 중복 카드 0%)
      const cCode = (l.country_code || '').toUpperCase().trim();
      const cName = l.country || '미확인';
      const cKey = cCode || cName;

      if (!countryMap.has(cKey)) {
        countryMap.set(cKey, {
          key: cKey,
          country: cName,
          countryCode: cCode || '--',
          count: 0,
          logins: 0,
          ips: new Set(),
          users: new Set(),
          lastTime: kstTime
        });
      }
      const cStat = countryMap.get(cKey);
      cStat.count++;
      if (l.action_type === 'LOGIN') cStat.logins++;
      if (l.ip && l.ip !== 'unknown') cStat.ips.add(l.ip);
      cStat.users.add(uKey);
      if (kstTime > cStat.lastTime) cStat.lastTime = kstTime;

      // 사용자 집계
      if (!userMap.has(uKey)) {
        userMap.set(uKey, {
          key: uKey,
          email: l.email || '',
          userName: l.user_name || '',
          userId: l.user_id || '',
          countryCode: cCode || '--',
          country: cName,
          city: l.city || '',
          lastIp: l.ip || 'unknown',
          ips: new Set(),
          lastSeen: kstTime,
          lastLogin: l.action_type === 'LOGIN' ? kstTime : '',
          loginCount: 0,
          totalActions: 0,
          tokens: 0,
          costUsd: 0,
          device: l.device || '',
          actionBreakdown: {}
        });
      }
      const uStat = userMap.get(uKey);
      uStat.totalActions++;
      if (kstTime > uStat.lastSeen) uStat.lastSeen = kstTime;
      if (l.action_type === 'LOGIN') {
        uStat.loginCount++;
        if (!uStat.lastLogin || kstTime > uStat.lastLogin) uStat.lastLogin = kstTime;
      }
      if (!uStat.email && l.email) uStat.email = l.email;
      if (!uStat.userName && l.user_name) uStat.userName = l.user_name;
      if ((uStat.country === '미확인' || !uStat.country) && cName !== '미확인') {
        uStat.country = cName;
        uStat.countryCode = cCode || uStat.countryCode;
      }
      if (!uStat.city && l.city) uStat.city = l.city;
      if (l.ip && l.ip !== 'unknown') {
        if (uStat.lastIp === 'unknown') uStat.lastIp = l.ip;
        uStat.ips.add(l.ip);
      }
      uStat.tokens += Number(l.tokens_used || 0);
      uStat.costUsd += Number(l.cost_usd || 0);
      uStat.actionBreakdown[actLabel] = (uStat.actionBreakdown[actLabel] || 0) + 1;
    }

    const countryList = Array.from(countryMap.values()).sort((a, b) => b.count - a.count);
    const userList = Array.from(userMap.values()).sort((a, b) => (b.lastSeen > a.lastSeen ? 1 : -1));
    const actionList = Array.from(actionCatMap.values()).sort((a, b) => b.count - a.count);
    const maxDailyActions = Math.max(1, ...dailySlots.map((d) => d.actions));

    return {
      totalLogs: rangedLogs.length,
      uniqueUsers: userList.length,
      todayUsers: todayUsers.size,
      uniqueIps: uniqueIps.size,
      uniqueCountries: countryList.filter((c) => c.country !== '미확인').length || countryList.length,
      loginCount,
      aiActionCount,
      studyActionCount,
      totalTokens,
      totalCostUsd,
      countryList,
      userList,
      actionList,
      dailySlots,
      maxDailyActions
    };
  }, [rangedLogs]);

  // 타임라인 상세 필터
  const filteredLogs = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();

    return rangedLogs.filter((l) => {
      if (selectedUserFilter) {
        const uKey = l.email || l.user_id || l.ip || 'anonymous';
        if (uKey !== selectedUserFilter && l.ip !== selectedUserFilter) return false;
      }

      if (countryFilter !== 'ALL') {
        const cKey = (l.country_code || '').toUpperCase().trim() || l.country || '미확인';
        if (cKey !== countryFilter && l.country !== countryFilter) return false;
      }

      if (categoryFilter !== 'ALL') {
        const cat = ACTION_META[l.action_type]?.category || 'other';
        if (cat !== categoryFilter) return false;
      }

      if (q) {
        const hay = [
          l.email,
          l.user_name,
          l.user_id,
          l.ip,
          l.country,
          l.country_code,
          l.city,
          l.action_label,
          l.action_type,
          l.detail,
          l.topic,
          l.device
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [rangedLogs, selectedUserFilter, countryFilter, categoryFilter, searchQuery]);

  const handleSaveServerSettings = async () => {
    saveConfiguredLogSettings({
      pcServerUrl: pcServerUrlInput,
      googleScriptUrl: googleScriptUrlInput,
      adminKey: adminKeyInput
    });

    const activePc = pcServerUrlInput.trim() || sourcesStatus.pcServer.url;
    if (activePc) {
      try {
        await fetch(`${activePc.replace(/\/+$/, '')}/api/config`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Admin-Key': adminKeyInput.trim() || DEFAULT_ADMIN_KEY
          },
          body: JSON.stringify({
            googleScriptUrl: googleScriptUrlInput.trim(),
            adminKey: adminKeyInput.trim() || DEFAULT_ADMIN_KEY,
            publishToGitHub: true
          })
        });
      } catch {
        // ignore
      }
    }

    setServerTestMsg('서버 연결 설정이 저장되었습니다. 데이터를 다시 불러옵니다...');
    await loadAllLogs(true, false);
  };

  const handleTestPc = async () => {
    const target = pcServerUrlInput.trim() || discoveredInfo.discoveredPcUrl || 'http://localhost:4000';
    setServerTestMsg(`PC 서버(${target}) 연결 확인 중...`);
    const res = await testPcServerConnection(target, adminKeyInput);
    if (res.ok) {
      setServerTestMsg(`PC 로그 서버 연결 성공 (저장된 로그: ${(res.totalLogs || 0).toLocaleString()}건)`);
    } else {
      setServerTestMsg(`PC 서버 연결 실패: ${res.error}`);
    }
  };

  const handleTestGoogle = async () => {
    setServerTestMsg('Google 스프레드시트 웹훅 서버 연결 확인 중...');
    const res = await testGoogleScriptConnection(googleScriptUrlInput, adminKeyInput);
    if (res.ok) {
      setServerTestMsg(`Google 스프레드시트 연결 성공 (누적 로그: ${(res.total || 0).toLocaleString()}건)`);
    } else {
      setServerTestMsg(`Google 스프레드시트 연결 실패: ${res.error}`);
    }
  };

  const handleCopyAppsScript = () => {
    navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_TEMPLATE);
    alert('Google Apps Script 코드가 클립보드에 복사되었습니다.');
  };

  const handleImportJsonFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        const arr = Array.isArray(parsed) ? parsed : (parsed.logs || []);
        if (!Array.isArray(arr) || arr.length === 0) {
          alert('유효한 활동 로그 데이터가 없습니다.');
          return;
        }
        const added = importActivityLogsToLocal(arr);
        if (sourcesStatus.pcServer.connected && sourcesStatus.pcServer.url) {
          try {
            await fetch(`${sourcesStatus.pcServer.url}/api/logs`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ logs: arr.slice(0, 300) })
            });
          } catch {
            // ignore
          }
        }
        await loadAllLogs(false, false);
        alert(`JSON 복원 완료 (총 ${arr.length.toLocaleString()}건 중 신규 ${added.toLocaleString()}건 병합)`);
      } catch (err) {
        alert('JSON 파일 파싱 오류: ' + err.message);
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  const handleDriveBackupLogs = async () => {
    const token = localStorage.getItem('gcp_access_token');
    if (!token) {
      alert('구글 드라이브 백업을 위해 [설정]에서 구글 계정 연동을 먼저 진행해주세요.');
      return;
    }
    if (logs.length === 0) {
      alert('백업할 로그 데이터가 없습니다.');
      return;
    }
    setIsDriveBusy(true);
    try {
      await uploadBackupToDrive(
        token,
        { type: 'inko_activity_logs_backup', exportedAt: new Date().toISOString(), total: logs.length, logs },
        ACTIVITY_LOGS_BACKUP_FILE
      );
      alert(`구글 드라이브에 ${logs.length.toLocaleString()}건의 로그가 백업되었습니다.`);
    } catch (err) {
      alert('구글 드라이브 백업 실패: ' + err.message);
    } finally {
      setIsDriveBusy(false);
    }
  };

  const handleDriveRestoreLogs = async () => {
    const token = localStorage.getItem('gcp_access_token');
    if (!token) {
      alert('구글 드라이브 복원을 위해 [설정]에서 구글 계정 연동을 먼저 진행해주세요.');
      return;
    }
    setIsDriveBusy(true);
    try {
      const found = await searchBackupFile(token, ACTIVITY_LOGS_BACKUP_FILE);
      if (!found) {
        alert(`백업 파일(${ACTIVITY_LOGS_BACKUP_FILE})을 찾을 수 없습니다.`);
        return;
      }
      const data = await downloadBackupFromDrive(token, found.id);
      const arr = Array.isArray(data?.logs) ? data.logs : [];
      const added = importActivityLogsToLocal(arr);
      await loadAllLogs(false, false);
      alert(`구글 드라이브 복원 완료 (총 ${arr.length.toLocaleString()}건 중 신규 ${added.toLocaleString()}건 병합)`);
    } catch (err) {
      alert('구글 드라이브 복원 실패: ' + err.message);
    } finally {
      setIsDriveBusy(false);
    }
  };

  const handleSafeArchiveClear = async () => {
    if (!window.confirm('현재 브라우저의 로컬 활동 로그 목록을 비우시겠습니까?\n(PC 서버 연결 시 기존 로그는 아카이브 폴더에 안전 보관됩니다.)')) {
      return;
    }
    try {
      if (sourcesStatus.pcServer.connected && sourcesStatus.pcServer.url) {
        const adminKey = getConfiguredLogSettings().adminKey;
        const res = await fetch(`${sourcesStatus.pcServer.url}/api/archive-clear`, {
          method: 'POST',
          headers: { 'X-Admin-Key': adminKey }
        });
        const data = await res.json().catch(() => ({}));
        if (data.message) alert(data.message);
      }
      clearLocalActivityLogs();
      await loadAllLogs(false, false);
    } catch (err) {
      alert('초기화 중 오류: ' + err.message);
    }
  };

  if (!authorized) {
    return (
      <div style={{ padding: '4rem 1.5rem', minHeight: '75vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="ui-card" style={{ maxWidth: '460px', width: '100%', padding: '2.4rem 2rem', textAlign: 'center' }}>
          <div style={{ background: '#fff1f2', width: '68px', height: '68px', borderRadius: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.2rem' }}>
            <ShieldAlert size={34} color="#e11d48" />
          </div>
          <h2 style={{ color: '#0f172a', fontSize: '1.4rem', fontWeight: '800', margin: '0 0 0.6rem' }}>접근 권한 없음 (관리자 전용)</h2>
          <p style={{ color: '#64748b', fontSize: '0.9rem', lineHeight: '1.6', marginBottom: '1.5rem' }}>
            중앙 통계는 등록된 관리자 구글 계정으로 로그인한 사용자만 열람할 수 있습니다.<br />
            현재 계정: <b style={{ color: '#e11d48' }}>{user?.email || '미로그인'}</b>
          </p>
          <button
            onClick={() => (window.location.href = '/settings')}
            style={{ width: '100%', padding: '0.85rem', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: '800', fontSize: '0.95rem', cursor: 'pointer' }}
          >
            설정으로 이동
          </button>
        </div>
      </div>
    );
  }

  const pendingCount = getPendingLogsCount();

  return (
    <div style={{ padding: '1rem', maxWidth: '1320px', margin: '0 auto', paddingBottom: '5rem' }}>
      {/* 상단 클린 헤더 */}
      <div
        style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '20px',
          padding: '1.25rem 1.5rem',
          marginBottom: '1rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem'
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginBottom: '0.45rem' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: '#eef2ff', color: '#4338ca', padding: '3px 10px', borderRadius: '999px', fontSize: '0.73rem', fontWeight: '800' }}>
              <Shield size={13} /> Malo 중앙 통계
            </span>
            <StatusBadge
              ok={sourcesStatus.cloudServer?.connected}
              okText={`클라우드 24H (${(sourcesStatus.cloudServer?.total || 0).toLocaleString()}건)`}
              offText="클라우드 24H 대기"
            />
            <StatusBadge
              ok={sourcesStatus.pcServer?.connected}
              okText={`PC 서버 (${(sourcesStatus.pcServer?.total || 0).toLocaleString()}건)`}
              offText="PC 서버 대기"
            />
            {sourcesStatus.googleSheets?.connected && (
              <StatusBadge ok={true} okText={`구글시트 (${sourcesStatus.googleSheets.total}건)`} />
            )}
          </div>
          <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: '800', color: '#0f172a', letterSpacing: '-0.3px' }}>
            방문자 · 국가 · 활동 지표 대시보드
          </h2>
          {myGeo?.ip && myGeo.ip !== 'unknown' && (
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: '#64748b', fontWeight: '600' }}>
              현재 내 접속: {myGeo.country} {myGeo.city ? `· ${myGeo.city}` : ''} · {myGeo.ip}
            </p>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#f8fafc', border: '1px solid #e2e8f0', padding: '0.5rem 0.8rem', borderRadius: '10px', fontSize: '0.8rem', fontWeight: '700', color: '#334155', cursor: 'pointer' }}>
            <input type="checkbox" checked={autoRefresh} onChange={(e) => setAutoRefresh(e.target.checked)} style={{ accentColor: '#4f46e5' }} />
            자동갱신
          </label>
          <button
            onClick={() => exportLogsToCSV(filteredLogs.length > 0 ? filteredLogs : rangedLogs)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '0.55rem 0.9rem', background: '#ffffff', color: '#0f172a', border: '1px solid #cbd5e1', borderRadius: '10px', fontWeight: '700', fontSize: '0.82rem', cursor: 'pointer' }}
          >
            <Download size={15} /> CSV 내보내기
          </button>
          <button
            onClick={() => loadAllLogs(true, false)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '0.55rem 0.95rem', background: '#4f46e5', color: '#ffffff', border: 'none', borderRadius: '10px', fontWeight: '800', fontSize: '0.82rem', cursor: 'pointer' }}
          >
            <RefreshCw size={15} className={isLoading ? 'spin' : ''} /> 새로고침
          </button>
        </div>
      </div>

      {/* 전역 기간 선택 바 + 메인 탭 */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
        <div style={{ display: 'inline-flex', gap: '4px', background: '#f1f5f9', padding: '4px', borderRadius: '12px', flexWrap: 'wrap' }}>
          {[
            { id: 'overview', label: '개요 · 지표 분석' },
            { id: 'timeline', label: `활동 로그 (${filteredLogs.length.toLocaleString()})` },
            { id: 'server', label: '서버 연결' },
            { id: 'backup', label: '백업 · 복원' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '0.52rem 0.95rem',
                border: 'none',
                borderRadius: '9px',
                fontWeight: '800',
                fontSize: '0.83rem',
                cursor: 'pointer',
                background: activeTab === tab.id ? '#ffffff' : 'transparent',
                color: activeTab === tab.id ? '#0f172a' : '#64748b',
                boxShadow: activeTab === tab.id ? '0 1px 3px rgba(15,23,42,0.08)' : 'none'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'inline-flex', gap: '4px', background: '#ffffff', border: '1px solid #e2e8f0', padding: '3px', borderRadius: '11px' }}>
          {DATE_RANGES.map((r) => (
            <button
              key={r.id}
              onClick={() => setDateRangeFilter(r.id)}
              style={{
                padding: '0.4rem 0.75rem',
                border: 'none',
                borderRadius: '8px',
                fontSize: '0.78rem',
                fontWeight: '800',
                cursor: 'pointer',
                background: dateRangeFilter === r.id ? '#4f46e5' : 'transparent',
                color: dateRangeFilter === r.id ? '#ffffff' : '#64748b'
              }}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* 상단 핵심 KPI 4개 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem', marginBottom: '1rem' }}>
        <KpiCard
          icon={<Users size={20} color="#4f46e5" />}
          bg="#eef2ff"
          title="고유 사용자 / 오늘 활성(DAU)"
          value={`${analytics.uniqueUsers.toLocaleString()}명`}
          sub={`오늘 활성 ${analytics.todayUsers}명 · 로그인 ${analytics.loginCount.toLocaleString()}회`}
        />
        <KpiCard
          icon={<Activity size={20} color="#059669" />}
          bg="#ecfdf5"
          title="기간 내 총 활동"
          value={`${analytics.totalLogs.toLocaleString()}건`}
          sub={pendingCount > 0 ? `미전송 대기 ${pendingCount}건` : `학습 완료·시작 ${analytics.studyActionCount.toLocaleString()}회`}
        />
        <KpiCard
          icon={<Globe size={20} color="#0284c7" />}
          bg="#f0f9ff"
          title="접속 국가 / 고유 IP"
          value={`${analytics.uniqueCountries.toLocaleString()}개국`}
          sub={`고유 접속 IP ${analytics.uniqueIps.toLocaleString()}개`}
        />
        <KpiCard
          icon={<Sparkles size={20} color="#d97706" />}
          bg="#fffbeb"
          title="AI 기능 활용 (생성·번역·특강)"
          value={`${analytics.aiActionCount.toLocaleString()}회`}
          sub={`누적 ${analytics.totalTokens.toLocaleString()} T · 약 ₩${Math.round(analytics.totalCostUsd * 1380).toLocaleString()}`}
        />
      </div>

      {/* ================================================================= */}
      {/* 탭 1: 개요 · 핵심 지표 분석                                          */}
      {/* ================================================================= */}
      {activeTab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* 2열 분석 행: 최근 7일 일별 추이 + 기능별 사용 비중 */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1rem' }}>
            {/* 최근 7일 일별 활동 & 방문자 추이 */}
            <div style={{ background: '#ffffff', borderRadius: '18px', padding: '1.25rem', border: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: '800', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <BarChart3 size={18} color="#4f46e5" /> 최근 7일 일별 활동 추이
                </h3>
                <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '700' }}>활동 수 · 방문자 수</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '0.5rem', alignItems: 'end', height: '150px', paddingTop: '12px' }}>
                {analytics.dailySlots.map((slot) => {
                  const pct = Math.max(6, Math.round((slot.actions / analytics.maxDailyActions) * 100));
                  return (
                    <div key={slot.date} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', height: '100%', justifyContent: 'flex-end' }}>
                      <span style={{ fontSize: '0.72rem', fontWeight: '800', color: slot.actions > 0 ? '#312e81' : '#94a3b8' }}>
                        {slot.actions}
                      </span>
                      <div
                        style={{
                          width: '100%',
                          maxWidth: '34px',
                          height: `${slot.actions > 0 ? pct : 4}%`,
                          background: slot.actions > 0 ? '#4f46e5' : '#e2e8f0',
                          borderRadius: '8px 8px 4px 4px',
                          transition: 'height 0.25s ease'
                        }}
                        title={`${slot.date}: 활동 ${slot.actions}건 / 사용자 ${slot.users.size}명`}
                      />
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569' }}>{slot.shortLabel}</div>
                        <div style={{ fontSize: '0.67rem', fontWeight: '600', color: '#94a3b8' }}>{slot.users.size}명</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 기능(행동)별 사용 비중 */}
            <div style={{ background: '#ffffff', borderRadius: '18px', padding: '1.25rem', border: '1px solid #e2e8f0' }}>
              <h3 style={{ margin: '0 0 1rem', fontSize: '0.98rem', fontWeight: '800', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Activity size={18} color="#059669" /> 기능별 사용 비중 TOP 6
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {analytics.actionList.slice(0, 6).map((item) => {
                  const ratio = analytics.totalLogs > 0 ? Math.round((item.count / analytics.totalLogs) * 100) : 0;
                  return (
                    <div key={item.label}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: '700', marginBottom: '4px' }}>
                        <span style={{ color: '#1e293b' }}>{item.label}</span>
                        <span style={{ color: '#64748b' }}>
                          {item.count.toLocaleString()}건 ({ratio}%)
                        </span>
                      </div>
                      <div style={{ width: '100%', height: '8px', background: '#f1f5f9', borderRadius: '999px', overflow: 'hidden' }}>
                        <div style={{ width: `${Math.max(3, ratio)}%`, height: '100%', background: item.color, borderRadius: '999px' }} />
                      </div>
                    </div>
                  );
                })}
                {analytics.actionList.length === 0 && (
                  <div style={{ textAlign: 'center', padding: '2rem 0', color: '#94a3b8', fontSize: '0.85rem' }}>
                    선택한 기간의 활동 데이터가 없습니다.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 국가별 접속 분포 (코드 기준 정규화) */}
          <div style={{ background: '#ffffff', borderRadius: '18px', padding: '1.25rem', border: '1px solid #e2e8f0' }}>
            <h3 style={{ margin: '0 0 0.95rem', fontSize: '0.98rem', fontWeight: '800', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Globe size={18} color="#0284c7" /> 접속 국가별 분포
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '0.75rem' }}>
              {analytics.countryList.map((c) => {
                const pct = analytics.totalLogs > 0 ? Math.round((c.count / analytics.totalLogs) * 100) : 0;
                return (
                  <div
                    key={c.key}
                    onClick={() => {
                      setCountryFilter(c.key);
                      setActiveTab('timeline');
                    }}
                    style={{
                      padding: '0.95rem 1.05rem',
                      borderRadius: '14px',
                      border: '1px solid #e2e8f0',
                      background: '#f8fafc',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '0.45rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                        <span style={{ fontSize: '0.72rem', fontWeight: '800', background: '#e0e7ff', color: '#3730a3', padding: '2px 7px', borderRadius: '6px', flexShrink: 0 }}>
                          {c.countryCode}
                        </span>
                        <span style={{ fontSize: '0.9rem', fontWeight: '800', color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {c.country}
                        </span>
                      </div>
                      <span style={{ background: '#dbeafe', color: '#1d4ed8', padding: '2px 8px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: '800', flexShrink: 0 }}>
                        {c.count.toLocaleString()}건 ({pct}%)
                      </span>
                    </div>
                    <div style={{ width: '100%', height: '5px', background: '#e2e8f0', borderRadius: '999px', overflow: 'hidden', marginBottom: '0.5rem' }}>
                      <div style={{ width: `${Math.max(4, pct)}%`, height: '100%', background: '#3b82f6' }} />
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#475569', fontWeight: '700', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                      <span>사용자 {c.users.size}명</span>
                      <span>로그인 {c.logins}회</span>
                      <span>IP {c.ips.size}개</span>
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '5px' }}>
                      최근 활동: {c.lastTime}
                    </div>
                  </div>
                );
              })}
              {analytics.countryList.length === 0 && (
                <div style={{ color: '#94a3b8', fontSize: '0.85rem', padding: '1rem 0' }}>접속 국가 기록이 없습니다.</div>
              )}
            </div>
          </div>

          {/* 사용자별 요약 테이블 */}
          <div style={{ background: '#ffffff', borderRadius: '18px', padding: '1.25rem', border: '1px solid #e2e8f0' }}>
            <h3 style={{ margin: '0 0 0.95rem', fontSize: '0.98rem', fontWeight: '800', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Users size={18} color="#4f46e5" /> 사용자별 접속 및 활동 요약 ({analytics.userList.length}명)
            </h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1.5px solid #e2e8f0', background: '#f8fafc', color: '#475569' }}>
                    <th style={{ padding: '0.75rem 0.7rem', fontWeight: '800' }}>사용자</th>
                    <th style={{ padding: '0.75rem 0.7rem', fontWeight: '800' }}>국가 · 도시</th>
                    <th style={{ padding: '0.75rem 0.7rem', fontWeight: '800' }}>최근 IP</th>
                    <th style={{ padding: '0.75rem 0.7rem', fontWeight: '800' }}>최근 활동 (KST)</th>
                    <th style={{ padding: '0.75rem 0.7rem', fontWeight: '800' }}>주요 활동</th>
                    <th style={{ padding: '0.75rem 0.7rem', fontWeight: '800' }}>상세</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.userList.map((u) => (
                    <tr key={u.key} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '0.75rem 0.7rem' }}>
                        <div style={{ fontWeight: '800', color: '#0f172a' }}>{u.email || '익명 방문자'}</div>
                        <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                          {u.userName ? `${u.userName} · ` : ''}{u.device}
                        </div>
                      </td>
                      <td style={{ padding: '0.75rem 0.7rem', whiteSpace: 'nowrap' }}>
                        <span style={{ fontSize: '0.7rem', fontWeight: '800', background: '#e0e7ff', color: '#3730a3', padding: '1px 6px', borderRadius: '5px', marginRight: '5px' }}>
                          {u.countryCode}
                        </span>
                        <span style={{ fontWeight: '700', color: '#1e293b' }}>{u.country}</span>
                        {u.city && <div style={{ fontSize: '0.73rem', color: '#64748b', marginTop: '2px' }}>{u.city}</div>}
                      </td>
                      <td style={{ padding: '0.75rem 0.7rem', whiteSpace: 'nowrap' }}>
                        <code style={{ background: '#f1f5f9', color: '#334155', padding: '3px 7px', borderRadius: '6px', fontWeight: '700', fontSize: '0.79rem' }}>
                          {u.lastIp}
                        </code>
                        {u.ips.size > 1 && <span style={{ marginLeft: '4px', fontSize: '0.72rem', color: '#94a3b8' }}>+{u.ips.size - 1}</span>}
                      </td>
                      <td style={{ padding: '0.75rem 0.7rem', whiteSpace: 'nowrap', fontSize: '0.79rem' }}>
                        <div style={{ fontWeight: '700', color: '#1e293b' }}>{u.lastSeen}</div>
                        {u.lastLogin && <div style={{ color: '#059669', fontSize: '0.73rem', fontWeight: '700' }}>로그인 {u.loginCount}회</div>}
                      </td>
                      <td style={{ padding: '0.75rem 0.7rem' }}>
                        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                          {Object.entries(u.actionBreakdown)
                            .sort((a, b) => b[1] - a[1])
                            .slice(0, 4)
                            .map(([act, cnt]) => (
                              <span key={act} style={{ background: '#f1f5f9', color: '#334155', padding: '2px 7px', borderRadius: '6px', fontSize: '0.73rem', fontWeight: '700' }}>
                                {act} {cnt}
                              </span>
                            ))}
                        </div>
                      </td>
                      <td style={{ padding: '0.75rem 0.7rem', whiteSpace: 'nowrap' }}>
                        <button
                          onClick={() => {
                            setSelectedUserFilter(u.key);
                            setActiveTab('timeline');
                          }}
                          style={{ padding: '0.42rem 0.75rem', background: '#eef2ff', color: '#4338ca', border: '1px solid #c7d2fe', borderRadius: '8px', fontWeight: '800', fontSize: '0.76rem', cursor: 'pointer' }}
                        >
                          로그 ({u.totalActions})
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 탭 2: 실시간 활동 로그 타임라인                                       */}
      {/* ================================================================= */}
      {activeTab === 'timeline' && (
        <div style={{ background: '#ffffff', borderRadius: '18px', padding: '1.25rem', border: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '1rem', alignItems: 'center' }}>
            <div style={{ flex: '1 1 240px', position: 'relative' }}>
              <Search size={16} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="이메일, 이름, IP, 국가, 도시, 활동 내용 검색..."
                style={{ width: '100%', padding: '0.62rem 0.85rem 0.62rem 2.2rem', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.84rem', fontWeight: '600', outline: 'none' }}
              />
            </div>

            <select
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              style={{ padding: '0.62rem 0.8rem', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.82rem', fontWeight: '700', background: '#fff' }}
            >
              <option value="ALL">전체 국가 ({analytics.countryList.length})</option>
              {analytics.countryList.map((c) => (
                <option key={c.key} value={c.key}>
                  [{c.countryCode}] {c.country} ({c.count})
                </option>
              ))}
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              style={{ padding: '0.62rem 0.8rem', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.82rem', fontWeight: '700', background: '#fff' }}
            >
              <option value="ALL">전체 행동 유형</option>
              <option value="auth">로그인 / 접속</option>
              <option value="ai">AI 단어생성 / 번역 / 특강</option>
              <option value="word">단어장 / 사전</option>
              <option value="study">학습 / 퀴즈</option>
              <option value="nav">메뉴 이동</option>
              <option value="system">언어 / 백업</option>
            </select>

            {(searchQuery || countryFilter !== 'ALL' || categoryFilter !== 'ALL' || selectedUserFilter) && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setCountryFilter('ALL');
                  setCategoryFilter('ALL');
                  setSelectedUserFilter('');
                }}
                style={{ padding: '0.6rem 0.85rem', borderRadius: '10px', border: 'none', background: '#fee2e2', color: '#dc2626', fontWeight: '800', fontSize: '0.8rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
              >
                <X size={14} /> 초기화
              </button>
            )}
          </div>

          {selectedUserFilter && (
            <div style={{ marginBottom: '0.85rem', padding: '0.65rem 0.9rem', borderRadius: '10px', background: '#eef2ff', border: '1px solid #c7d2fe', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <span style={{ fontSize: '0.83rem', fontWeight: '700', color: '#3730a3' }}>
                선택 사용자 필터: <b>{selectedUserFilter}</b> ({filteredLogs.length.toLocaleString()}건)
              </span>
              <button
                onClick={() => setSelectedUserFilter('')}
                style={{ background: '#4f46e5', color: '#fff', border: 'none', borderRadius: '8px', padding: '3px 10px', fontSize: '0.76rem', fontWeight: '800', cursor: 'pointer' }}
              >
                전체 보기
              </button>
            </div>
          )}

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.83rem' }}>
              <thead>
                <tr style={{ borderBottom: '1.5px solid #e2e8f0', background: '#f8fafc', color: '#475569' }}>
                  <th style={{ padding: '0.75rem 0.7rem', fontWeight: '800', whiteSpace: 'nowrap' }}>일시 (KST)</th>
                  <th style={{ padding: '0.75rem 0.7rem', fontWeight: '800' }}>사용자</th>
                  <th style={{ padding: '0.75rem 0.7rem', fontWeight: '800' }}>국가 · 도시</th>
                  <th style={{ padding: '0.75rem 0.7rem', fontWeight: '800' }}>IP</th>
                  <th style={{ padding: '0.75rem 0.7rem', fontWeight: '800' }}>행동</th>
                  <th style={{ padding: '0.75rem 0.7rem', fontWeight: '800' }}>상세 내역</th>
                  <th style={{ padding: '0.75rem 0.7rem', fontWeight: '800' }}>환경</th>
                  <th style={{ padding: '0.75rem 0.7rem', fontWeight: '800' }}>출처</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.slice(0, visibleLimit).map((log) => {
                  const meta = ACTION_META[log.action_type] || { label: log.action_label || log.action_type, color: '#334155', bg: '#f1f5f9' };
                  const userTargetKey = log.email || log.user_id || log.ip;
                  return (
                    <tr key={log.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '0.72rem 0.7rem', whiteSpace: 'nowrap', color: '#334155', fontWeight: '700', fontSize: '0.79rem' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Clock size={12} color="#94a3b8" />
                          {log.kst_time || formatKstTimestamp(log.created_at)}
                        </div>
                      </td>
                      <td style={{ padding: '0.72rem 0.7rem' }}>
                        <button
                          onClick={() => setSelectedUserFilter(userTargetKey)}
                          style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', cursor: 'pointer' }}
                        >
                          <div style={{ fontWeight: '800', color: log.email ? '#0f172a' : '#64748b' }}>
                            {log.email || '익명 방문자'}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                            {log.user_name ? `${log.user_name} · ` : ''}{(log.user_id || '').slice(0, 12)}
                          </div>
                        </button>
                      </td>
                      <td style={{ padding: '0.72rem 0.7rem', whiteSpace: 'nowrap' }}>
                        <span style={{ fontSize: '0.7rem', fontWeight: '800', background: '#e0e7ff', color: '#3730a3', padding: '1px 5px', borderRadius: '4px', marginRight: '5px' }}>
                          {log.country_code || '--'}
                        </span>
                        <span style={{ fontWeight: '700', color: '#1e293b' }}>{log.country || '미확인'}</span>
                        {log.city && <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{log.city}</div>}
                      </td>
                      <td style={{ padding: '0.72rem 0.7rem', whiteSpace: 'nowrap' }}>
                        <code
                          onClick={() => setSelectedUserFilter(log.ip)}
                          style={{ fontSize: '0.78rem', color: '#2563eb', background: '#eff6ff', padding: '2px 6px', borderRadius: '6px', fontWeight: '700', cursor: 'pointer' }}
                        >
                          {log.ip || 'unknown'}
                        </code>
                      </td>
                      <td style={{ padding: '0.72rem 0.7rem', whiteSpace: 'nowrap' }}>
                        <span style={{ background: meta.bg, color: meta.color, padding: '3px 8px', borderRadius: '7px', fontWeight: '800', fontSize: '0.75rem' }}>
                          {log.action_label || meta.label}
                        </span>
                      </td>
                      <td style={{ padding: '0.72rem 0.7rem', maxWidth: '340px', color: '#334155', fontWeight: '600', lineHeight: '1.4' }}>
                        <div>{log.detail || log.topic || '-'}</div>
                      </td>
                      <td style={{ padding: '0.72rem 0.7rem', whiteSpace: 'nowrap', fontSize: '0.75rem', color: '#64748b', fontWeight: '600' }}>
                        {log.device || '-'}
                      </td>
                      <td style={{ padding: '0.72rem 0.7rem', whiteSpace: 'nowrap', fontSize: '0.74rem', fontWeight: '800' }}>
                        {log.source === 'vercel-cloud' ? (
                          <span style={{ color: '#4f46e5' }}>클라우드 24H</span>
                        ) : log.source?.includes('pc') ? (
                          <span style={{ color: '#059669' }}>PC서버</span>
                        ) : log.source?.includes('google') ? (
                          <span style={{ color: '#2563eb' }}>구글시트</span>
                        ) : (
                          <span style={{ color: '#64748b' }}>로컬</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {filteredLogs.length === 0 && (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: '2.5rem 1rem', color: '#94a3b8', fontWeight: '700' }}>
                      조건에 해당하는 활동 로그가 없습니다.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {filteredLogs.length > visibleLimit && (
            <div style={{ textAlign: 'center', marginTop: '1rem' }}>
              <button
                onClick={() => setVisibleLimit((prev) => prev + 200)}
                style={{ padding: '0.65rem 1.4rem', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#f8fafc', fontWeight: '800', fontSize: '0.82rem', color: '#334155', cursor: 'pointer' }}
              >
                더 보기 ({visibleLimit.toLocaleString()} / {filteredLogs.length.toLocaleString()}건)
              </button>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* 탭 3: 서버 연결 설정                                                */}
      {/* ================================================================= */}
      {activeTab === 'server' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* 1. Vercel 24시간 클라우드 수집 안내 */}
          <div style={{ background: '#ffffff', borderRadius: '18px', padding: '1.35rem', border: '1px solid #c7d2fe' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '0.65rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: '800', color: '#312e81', display: 'flex', alignItems: 'center', gap: '7px' }}>
                <Cloud size={19} color="#4f46e5" /> 1. 기본 24시간 클라우드 수집 (/api/logs)
              </h3>
              <StatusBadge ok={sourcesStatus.cloudServer?.connected} okText={`가동중 (${sourcesStatus.cloudServer?.total || 0}건)`} offText="GITHUB_TOKEN 설정 필요" />
            </div>
            <p style={{ margin: 0, fontSize: '0.84rem', color: '#475569', lineHeight: '1.6' }}>
              PC를 켜두지 않아도 전 세계 모든 방문자의 접속·로그인·활동 기록이 Vercel 서버리스 API를 통해 GitHub <code>dict-data</code> 브랜치에 24시간 자동 수집됩니다.
              Vercel 프로젝트 <b>Settings → Environment Variables</b>에 <code>GITHUB_TOKEN</code>을 등록하면 즉시 활성화됩니다.
            </p>
          </div>

          {/* 2. 내 PC 서버 설정 */}
          <div style={{ background: '#ffffff', borderRadius: '18px', padding: '1.35rem', border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '0.85rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: '800', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '7px' }}>
                <Server size={19} color="#2563eb" /> 2. 내 PC 로컬/터널 로그 서버 (선택)
              </h3>
              <StatusBadge ok={sourcesStatus.pcServer?.connected} okText={`연결됨 (${sourcesStatus.pcServer?.total || 0}건)`} offText="미연결" />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>PC 서버 주소</label>
                <input
                  type="text"
                  value={pcServerUrlInput}
                  onChange={(e) => setPcServerUrlInput(e.target.value)}
                  placeholder={discoveredInfo.discoveredPcUrl || 'http://localhost:4000'}
                  style={{ width: '100%', padding: '0.68rem 0.85rem', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.84rem' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>관리자 키 (Admin Key)</label>
                <input
                  type="text"
                  value={adminKeyInput}
                  onChange={(e) => setAdminKeyInput(e.target.value)}
                  placeholder="inko-admin-2026"
                  style={{ width: '100%', padding: '0.68rem 0.85rem', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.84rem' }}
                />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <button onClick={handleTestPc} style={{ padding: '0.6rem 1rem', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#fff', color: '#334155', fontWeight: '700', fontSize: '0.82rem', cursor: 'pointer' }}>
                PC 서버 연결 테스트
              </button>
              <a href="http://localhost:4000" target="_blank" rel="noreferrer" style={{ padding: '0.6rem 1rem', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#f8fafc', color: '#334155', fontWeight: '700', fontSize: '0.82rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <ExternalLink size={14} /> 로컬 모니터 열기
              </a>
            </div>
          </div>

          {/* 3. 구글 시트 웹훅 (선택) */}
          <div style={{ background: '#ffffff', borderRadius: '18px', padding: '1.35rem', border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '0.75rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: '800', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '7px' }}>
                <FileSpreadsheet size={19} color="#059669" /> 3. Google 스프레드시트 웹훅 (선택)
              </h3>
              <StatusBadge ok={sourcesStatus.googleSheets?.connected} okText={`연결됨 (${sourcesStatus.googleSheets?.total || 0}건)`} offText="선택 설정" />
            </div>
            <input
              type="text"
              value={googleScriptUrlInput}
              onChange={(e) => setGoogleScriptUrlInput(e.target.value)}
              placeholder="https://script.google.com/macros/s/.../exec"
              style={{ width: '100%', padding: '0.68rem 0.85rem', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.84rem', marginBottom: '0.75rem' }}
            />
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <button onClick={handleCopyAppsScript} style={{ padding: '0.6rem 1rem', borderRadius: '10px', border: 'none', background: '#059669', color: '#fff', fontWeight: '700', fontSize: '0.82rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <Copy size={14} /> Apps Script 코드 복사
              </button>
              <button onClick={() => setShowAppsScriptGuide((p) => !p)} style={{ padding: '0.6rem 1rem', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#fff', color: '#334155', fontWeight: '700', fontSize: '0.82rem', cursor: 'pointer' }}>
                {showAppsScriptGuide ? '설치 방법 닫기' : '설치 방법 보기'}
              </button>
              <button onClick={handleTestGoogle} style={{ padding: '0.6rem 1rem', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#fff', color: '#334155', fontWeight: '700', fontSize: '0.82rem', cursor: 'pointer' }}>
                연결 테스트
              </button>
            </div>
            {showAppsScriptGuide && (
              <ol style={{ margin: '0.85rem 0 0', paddingLeft: '1.2rem', fontSize: '0.82rem', color: '#475569', lineHeight: '1.65' }}>
                <li>새 구글 스프레드시트(sheets.new)에서 [확장 프로그램 → Apps Script]를 엽니다.</li>
                <li>복사한 코드를 붙여넣고 저장한 뒤 [배포 → 새 배포 → 웹 앱]으로 배포합니다.</li>
                <li>액세스 권한을 [모든 사용자]로 선택하고 발급된 URL을 위에 입력 후 저장합니다.</li>
              </ol>
            )}
          </div>

          {serverTestMsg && (
            <div style={{ padding: '0.85rem 1rem', borderRadius: '12px', background: '#0f172a', color: '#f8fafc', fontSize: '0.84rem', fontWeight: '600' }}>
              {serverTestMsg}
            </div>
          )}

          <button
            onClick={handleSaveServerSettings}
            style={{ padding: '0.85rem', borderRadius: '12px', border: 'none', background: '#4f46e5', color: '#fff', fontWeight: '800', fontSize: '0.92rem', cursor: 'pointer' }}
          >
            서버 설정 저장 및 동기화
          </button>
        </div>
      )}

      {/* ================================================================= */}
      {/* 탭 4: 백업 · 복원 센터                                              */}
      {/* ================================================================= */}
      {activeTab === 'backup' && (
        <div style={{ background: '#ffffff', borderRadius: '18px', padding: '1.35rem', border: '1px solid #e2e8f0' }}>
          <h3 style={{ margin: '0 0 0.45rem', fontSize: '1.05rem', fontWeight: '800', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '7px' }}>
            <HardDrive size={19} color="#4f46e5" /> 활동 로그 백업 및 복원
          </h3>
          <p style={{ margin: '0 0 1.2rem', color: '#64748b', fontSize: '0.85rem' }}>
            현재 통합 로그 <b>{logs.length.toLocaleString()}건</b>을 CSV, JSON 또는 구글 드라이브로 백업하고 복원할 수 있습니다.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.85rem', marginBottom: '1.25rem' }}>
            <div style={{ padding: '1.1rem', borderRadius: '14px', border: '1px solid #e2e8f0', background: '#f8fafc' }}>
              <div style={{ fontWeight: '800', color: '#0f172a', fontSize: '0.92rem', marginBottom: '0.35rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <FileSpreadsheet size={17} color="#059669" /> 엑셀(CSV) 백업
              </div>
              <p style={{ fontSize: '0.79rem', color: '#64748b', margin: '0 0 0.85rem', lineHeight: '1.5' }}>
                UTF-8 BOM이 적용되어 엑셀에서 한글 깨짐 없이 바로 열 수 있습니다.
              </p>
              <button
                onClick={() => { if (!exportLogsToCSV(logs)) alert('내보낼 로그가 없습니다.'); }}
                style={{ width: '100%', padding: '0.68rem', borderRadius: '10px', border: 'none', background: '#059669', color: '#fff', fontWeight: '800', fontSize: '0.82rem', cursor: 'pointer' }}
              >
                CSV 다운로드
              </button>
            </div>

            <div style={{ padding: '1.1rem', borderRadius: '14px', border: '1px solid #e2e8f0', background: '#f8fafc' }}>
              <div style={{ fontWeight: '800', color: '#0f172a', fontSize: '0.92rem', marginBottom: '0.35rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <FileJson size={17} color="#2563eb" /> JSON 백업 · 복원
              </div>
              <p style={{ fontSize: '0.79rem', color: '#64748b', margin: '0 0 0.85rem', lineHeight: '1.5' }}>
                전체 원본 필드를 그대로 저장하거나 다른 기기에서 병합합니다.
              </p>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  onClick={() => { if (!exportLogsToJSON(logs)) alert('내보낼 로그가 없습니다.'); }}
                  style={{ flex: 1, padding: '0.68rem', borderRadius: '10px', border: 'none', background: '#2563eb', color: '#fff', fontWeight: '800', fontSize: '0.8rem', cursor: 'pointer' }}
                >
                  저장
                </button>
                <label style={{ flex: 1, padding: '0.68rem', borderRadius: '10px', border: '1px solid #2563eb', background: '#fff', color: '#2563eb', fontWeight: '800', fontSize: '0.8rem', cursor: 'pointer', textAlign: 'center' }}>
                  복원
                  <input type="file" accept=".json" onChange={handleImportJsonFile} style={{ display: 'none' }} />
                </label>
              </div>
            </div>

            <div style={{ padding: '1.1rem', borderRadius: '14px', border: '1px solid #e2e8f0', background: '#f8fafc' }}>
              <div style={{ fontWeight: '800', color: '#0f172a', fontSize: '0.92rem', marginBottom: '0.35rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Cloud size={17} color="#4f46e5" /> 구글 드라이브 백업
              </div>
              <p style={{ fontSize: '0.79rem', color: '#64748b', margin: '0 0 0.85rem', lineHeight: '1.5' }}>
                구글 드라이브({ACTIVITY_LOGS_BACKUP_FILE})에 안전하게 보관합니다.
              </p>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  onClick={handleDriveBackupLogs}
                  disabled={isDriveBusy}
                  style={{ flex: 1, padding: '0.68rem', borderRadius: '10px', border: 'none', background: '#4f46e5', color: '#fff', fontWeight: '800', fontSize: '0.8rem', cursor: 'pointer' }}
                >
                  백업
                </button>
                <button
                  onClick={handleDriveRestoreLogs}
                  disabled={isDriveBusy}
                  style={{ flex: 1, padding: '0.68rem', borderRadius: '10px', border: '1px solid #4f46e5', background: '#fff', color: '#4f46e5', fontWeight: '800', fontSize: '0.8rem', cursor: 'pointer' }}
                >
                  복원
                </button>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', paddingTop: '1rem', borderTop: '1px solid #e2e8f0' }}>
            <button
              onClick={async () => {
                const res = await flushPendingLogs();
                await loadAllLogs(false, false);
                alert(`동기화 완료 (전송: ${res.sent || 0}건 / 남은 대기: ${res.remaining || 0}건)`);
              }}
              style={{ padding: '0.62rem 1rem', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#f8fafc', color: '#334155', fontWeight: '700', fontSize: '0.82rem', cursor: 'pointer' }}
            >
              미전송 대기 로그 즉시 전송 ({pendingCount}건)
            </button>

            <button
              onClick={handleSafeArchiveClear}
              style={{ padding: '0.62rem 1rem', borderRadius: '10px', border: '1px solid #fecdd3', background: '#fff1f2', color: '#dc2626', fontWeight: '700', fontSize: '0.82rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
            >
              <Trash2 size={14} /> 로컬 로그 비우기
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const StatusBadge = ({ ok, okText, offText }) => (
  <span
    style={{
      padding: '3px 9px',
      borderRadius: '999px',
      fontSize: '0.73rem',
      fontWeight: '800',
      background: ok ? '#ecfdf5' : '#f1f5f9',
      color: ok ? '#047857' : '#64748b',
      border: ok ? '1px solid #a7f3d0' : '1px solid #e2e8f0'
    }}
  >
    {ok ? okText : offText}
  </span>
);

const KpiCard = ({ icon, bg, title, value, sub }) => (
  <div style={{ background: '#ffffff', padding: '1.1rem 1.2rem', borderRadius: '16px', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
    <div style={{ background: bg, width: '44px', height: '44px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      {icon}
    </div>
    <div style={{ minWidth: 0 }}>
      <div style={{ fontSize: '0.77rem', color: '#64748b', fontWeight: '700', marginBottom: '2px' }}>{title}</div>
      <div style={{ fontSize: '1.32rem', fontWeight: '800', color: '#0f172a', letterSpacing: '-0.4px' }}>{value}</div>
      <div style={{ fontSize: '0.73rem', color: '#94a3b8', fontWeight: '600', marginTop: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{sub}</div>
    </div>
  </div>
);

export default AdminStats;
