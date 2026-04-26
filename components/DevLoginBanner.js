import { useSession, signIn, signOut } from "next-auth/react";
import { useState } from "react";

/**
 * DevLoginBanner — only rendered in development (NODE_ENV !== 'production').
 * Provides a quick way to sign in/out with a mock user so you can test
 * auth-gated content (staff roles) without real Azure AD credentials.
 */
export default function DevLoginBanner() {
  const { data: session, status } = useSession();
  const [name,  setName]  = useState("Dev User");
  const [email, setEmail] = useState("dev@ecrchs.net");
  const [open,  setOpen]  = useState(true);

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        style={styles.pill}
        title="Open Dev Panel"
      >
        🛠 DEV
      </button>
    );
  }

  return (
    <div style={styles.banner}>
      <div style={styles.left}>
        <span style={styles.badge}>🛠 DEV MODE</span>
        {status === "loading" && <span style={styles.label}>loading…</span>}
        {status === "authenticated" && (
          <>
            <span style={styles.label}>
              Signed in as <strong>{session.user.name}</strong> ({session.user.email})
            </span>
            <button style={styles.btn} onClick={() => signOut({ redirect: false })}>
              Sign Out
            </button>
          </>
        )}
        {status === "unauthenticated" && (
          <>
            <input
              style={styles.input}
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Display name"
              title="Mock user display name"
            />
            <input
              style={styles.input}
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Email"
              title="Mock user email"
            />
            <button
              style={styles.btnPrimary}
              onClick={() =>
                signIn("dev-credentials", {
                  redirect: false,
                  name,
                  email,
                })
              }
            >
              Sign In as Dev User
            </button>
          </>
        )}
      </div>
      <button style={styles.close} onClick={() => setOpen(false)} title="Collapse dev panel">
        ✕
      </button>
    </div>
  );
}

// Inline styles — keeps this self-contained and doesn't pollute Tailwind
const styles = {
  banner: {
    display:         "flex",
    alignItems:      "center",
    justifyContent:  "space-between",
    background:      "#fbbf24",
    borderBottom:    "2px solid #d97706",
    padding:         "6px 16px",
    fontFamily:      "monospace",
    fontSize:        "13px",
    color:           "#1c1c1c",
    zIndex:          9999,
    flexWrap:        "wrap",
    gap:             "8px",
    position:        "relative",
  },
  left: {
    display:     "flex",
    alignItems:  "center",
    flexWrap:    "wrap",
    gap:         "8px",
  },
  badge: {
    background:   "#d97706",
    color:        "#fff",
    borderRadius: "4px",
    padding:      "2px 8px",
    fontWeight:   "bold",
    fontSize:     "12px",
  },
  label: {
    color: "#1c1c1c",
  },
  input: {
    border:       "1px solid #92400e",
    borderRadius: "4px",
    padding:      "2px 6px",
    fontSize:     "13px",
    fontFamily:   "monospace",
    background:   "#fffbeb",
    width:        "180px",
  },
  btn: {
    background:   "#92400e",
    color:        "#fff",
    border:       "none",
    borderRadius: "4px",
    padding:      "3px 10px",
    cursor:       "pointer",
    fontSize:     "12px",
    fontWeight:   "bold",
  },
  btnPrimary: {
    background:   "#1d4ed8",
    color:        "#fff",
    border:       "none",
    borderRadius: "4px",
    padding:      "3px 10px",
    cursor:       "pointer",
    fontSize:     "12px",
    fontWeight:   "bold",
  },
  close: {
    background:   "transparent",
    border:       "none",
    cursor:       "pointer",
    fontSize:     "16px",
    color:        "#92400e",
    lineHeight:   1,
    padding:      "0 4px",
  },
  pill: {
    position:     "fixed",
    bottom:       "16px",
    right:        "16px",
    background:   "#fbbf24",
    border:       "2px solid #d97706",
    borderRadius: "20px",
    padding:      "6px 14px",
    fontFamily:   "monospace",
    fontWeight:   "bold",
    fontSize:     "13px",
    cursor:       "pointer",
    zIndex:       9999,
    boxShadow:    "0 2px 8px rgba(0,0,0,0.2)",
  },
};
