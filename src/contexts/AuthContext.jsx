import React, { createContext, useState, useEffect, useContext } from 'react';
import { useLanguage } from './LanguageContext';
import { trackActivity } from '../utils/activityLogger';

const AuthContext = createContext();

const getOnboardingKey = (email) => {
  const clean = (email || '').toLowerCase().trim();
  return clean ? `onboarding_done_${clean}` : 'onboarding_done';
};

const checkAccountOnboarded = (userObj) => {
  if (!userObj || !userObj.email) return false;
  const key = getOnboardingKey(userObj.email);
  return localStorage.getItem(key) === 'true';
};

export const AuthProvider = ({ children }) => {
  const { userLang, studyLang } = useLanguage();
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('auth_user');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      localStorage.removeItem('auth_user');
      return null;
    }
  });

  const [isOnboarded, setIsOnboarded] = useState(() => {
    try {
      const saved = localStorage.getItem('auth_user');
      if (!saved) return false;
      const parsed = JSON.parse(saved);
      return checkAccountOnboarded(parsed);
    } catch {
      return false;
    }
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = () => {
      const savedUser = localStorage.getItem('auth_user');
      if (savedUser) {
        try {
          const parsed = JSON.parse(savedUser);
          setUser(parsed);
          setIsOnboarded(checkAccountOnboarded(parsed));
        } catch (e) {
          localStorage.removeItem('auth_user');
          setUser(null);
          setIsOnboarded(false);
        }
      } else {
        setIsOnboarded(false);
      }
      setLoading(false);
    };
    initAuth();
  }, []);

  const login = (userData) => {
    setUser(userData);
    localStorage.setItem('auth_user', JSON.stringify(userData));
    if (userData?.email) {
      localStorage.setItem('user_email', userData.email.toLowerCase().trim());
    }
    // 계정별 온보딩 완료 여부 확인: 새 구글 계정이면 무조건 모국어/학습언어 선택(Onboarding) 화면 표시
    const onboarded = checkAccountOnboarded(userData);
    setIsOnboarded(onboarded);

    trackActivity('LOGIN', {
      email: userData?.email,
      userName: userData?.name,
      detail: `구글 로그인 성공 (${userData?.name || ''} · ${userData?.email || ''})`
    });
  };

  const logout = () => {
    const prevEmail = user?.email;
    trackActivity('LOGOUT', {
      email: prevEmail,
      userName: user?.name,
      detail: `로그아웃 (${prevEmail || '익명'})`
    });
    setUser(null);
    setIsOnboarded(false);
    localStorage.removeItem('auth_user');
    localStorage.removeItem('user_email');
    localStorage.removeItem('gcp_access_token');
    localStorage.removeItem('gcp_token_expiry');
  };

  const completeOnboarding = (selectedStudyLang) => {
    const finalStudy = selectedStudyLang || studyLang || 'id';
    const key = getOnboardingKey(user?.email);
    localStorage.setItem(key, 'true');
    localStorage.setItem('onboarding_done', 'true');
    setIsOnboarded(true);

    trackActivity('ONBOARDING', {
      email: user?.email,
      detail: `초기 언어 설정 완료 (UI: ${userLang}, 학습: ${finalStudy})`
    });
  };

  return (
    <AuthContext.Provider value={{ user, isOnboarded, loading, login, logout, completeOnboarding }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
