'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useFirebaseAuth } from '@/components/Auth/FirebaseAuthContext';
import { useGameStore } from '@/store/useGameStore';
import { createDefaultProject } from '@/lib/defaultProject';

type NavLink = {
  label: string;
  href: string;
  icon?: JSX.Element;
};

const NAV_LINKS: NavLink[] = [
  { label: 'Arcade Hub', href: '/' },
  { label: 'Explore Directory', href: '/explore' },
  { label: 'Sprite Maker', href: '/art' },
  { label: 'Game Maker', href: '/rules' },
  { label: 'My Projects', href: '/projects' },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { isLoaded, isSignedIn, user, signOut } = useFirebaseAuth();
  const { createNewProject, setActiveTab } = useGameStore();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);

  const profileImage = user?.photoURL ?? null;
  const displayName =
    user?.displayName ||
    user?.email ||
    'Account';

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLogout = async () => {
    setIsAccountMenuOpen(false);
    await signOut();
    router.push('/');
  };

  const handleCreateNewProject = () => {
    createNewProject(createDefaultProject(user?.uid || null));
    setActiveTab('art');
    router.push('/art');
  };

  const isActive = (href: string) => {
    if (pathname === href) return true;
    if (href === '/' && pathname === '/') return true;
    if (href.startsWith('/play/') && pathname.startsWith('/play/')) return true;
    if (href.startsWith('/art') && pathname.startsWith('/art')) return true;
    if (href.startsWith('/rules') && pathname.startsWith('/rules')) return true;
    return false;
  };

  const renderCTA = () => {
    if (!isLoaded) {
      return <span className="auth-loading" aria-label="Loading account" />;
    }

    if (isSignedIn) {
      return (
        <>
          <button
            className="btn btn-primary btn-create"
            onClick={handleCreateNewProject}
          >
            <span className="btn-icon">+</span>
            <span>Create New Project</span>
          </button>
          <div className="user-menu">
            <button
              className="user-avatar"
              aria-label="Open account menu"
              aria-expanded={isAccountMenuOpen}
              onClick={() => setIsAccountMenuOpen(!isAccountMenuOpen)}
            >
              {profileImage ? (
                <img src={profileImage} alt="" />
              ) : (
                <span className="avatar-placeholder">
                  {displayName.charAt(0).toUpperCase()}
                </span>
              )}
            </button>
            {isAccountMenuOpen && (
              <div className="account-menu">
                <span className="account-menu-name">{displayName}</span>
                {user?.email && (
                  <span className="account-menu-email">{user.email}</span>
                )}
                <button
                  className="btn btn-small btn-outline"
                  onClick={handleLogout}
                >
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </>
      );
    }

    return (
      <>
        <Link href="/sign-in" className="btn btn-outline">
          Sign In
        </Link>
        <Link href="/sign-up" className="btn btn-cta">
          Sign Up
        </Link>
      </>
    );
  };

  const isInStudio =
    pathname.startsWith('/art') || pathname.startsWith('/rules');
  const showGuestCTA = isLoaded && !isSignedIn && isInStudio;

  return (
    <nav className={`navbar ${isScrolled ? 'scrolled' : ''}`}>
      <div className="navbar-container">
        <Link href="/" className="navbar-brand">
          <Image
            className="logo-image"
            src="/logo.svg"
            alt="CodeMechanic"
            width={204}
            height={50}
            priority
          />
        </Link>

        <div className="navbar-links">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`nav-link ${isActive(link.href) ? 'active' : ''}`}
            >
              {link.icon && <span className="nav-icon">{link.icon}</span>}
              <span>{link.label}</span>
            </Link>
          ))}
        </div>

        <div className="navbar-cta">{renderCTA()}</div>
      </div>

      {showGuestCTA && (
        <div className="guest-banner">
          <span className="guest-icon">👤</span>
          <span>Guest Sandbox Mode</span>
          <Link className="btn btn-small btn-outline" href="/sign-up">
            Sign Up to Save
          </Link>
        </div>
      )}
    </nav>
  );
}

export default Navbar;
