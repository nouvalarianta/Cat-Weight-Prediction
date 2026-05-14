'use client';

import { useState } from 'react';
import Link from 'next/link';
import styles from './Navbar.module.css';

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <nav className={styles.navbar}>
      <div className={`container ${styles.navContainer}`}>
        <Link href="/" className={styles.logo}>
          <span className={styles.logoIcon}>🐱</span>
          <span className={styles.logoText}>
            Cat<span className="gradient-text">Weight</span> AI
          </span>
        </Link>

        <button
          className={styles.menuToggle}
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
        >
          <span className={`${styles.menuBar} ${menuOpen ? styles.open : ''}`} />
          <span className={`${styles.menuBar} ${menuOpen ? styles.open : ''}`} />
          <span className={`${styles.menuBar} ${menuOpen ? styles.open : ''}`} />
        </button>

        <div className={`${styles.navLinks} ${menuOpen ? styles.navLinksOpen : ''}`}>
          <Link href="/" className={styles.navLink} onClick={() => setMenuOpen(false)}>
            Home
          </Link>
          <Link href="/admin/login" className={styles.navLink} onClick={() => setMenuOpen(false)}>
            Admin
          </Link>
        </div>
      </div>
    </nav>
  );
}
