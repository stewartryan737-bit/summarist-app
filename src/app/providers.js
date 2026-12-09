"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { getFirebaseServices, isFirebaseConfigured } from "../lib/firebase";

const AuthContext = createContext(null);

function firebaseSetupMessage() {
  return "Firebase is not configured yet. Add the Firebase values to .env.local, then restart the development server.";
}

function requireServices() {
  const services = getFirebaseServices();

  if (!services) {
    throw new Error(firebaseSetupMessage());
  }

  return services;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }

  return context;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(isFirebaseConfigured);
  const [profile, setProfile] = useState({
    savedBooks: [],
    finishedBooks: [],
    subscription: null,
  });
  const [firebaseError, setFirebaseError] = useState("");
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authReturnTo, setAuthReturnTo] = useState("/for-you");

  useEffect(() => {
    if (!isFirebaseConfigured) {
      return undefined;
    }

    let isCancelled = false;
    let unsubscribe;

    Promise.resolve()
      .then(() => getFirebaseServices())
      .then((services) => {
        if (isCancelled) {
          return;
        }

        if (!services) {
          setAuthLoading(false);
          return;
        }

        unsubscribe = onAuthStateChanged(
          services.auth,
          (currentUser) => {
            setUser(currentUser);
            if (!currentUser) {
              setProfile({
                savedBooks: [],
                finishedBooks: [],
                subscription: null,
              });
            }
            setAuthLoading(false);
            setFirebaseError("");
          },
          (error) => {
            setAuthLoading(false);
            setFirebaseError(
              `Firebase sign-in status could not be loaded: ${error.message}`,
            );
          },
        );
      })
      .catch((error) => {
        if (!isCancelled) {
          setAuthLoading(false);
          setFirebaseError(error.message);
        }
      });

    return () => {
      isCancelled = true;
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, []);

  useEffect(() => {
    if (!user) {
      return undefined;
    }

    let isCancelled = false;
    let unsubscribeSaved;
    let unsubscribeFinished;
    let unsubscribeProfile;

    Promise.resolve()
      .then(() => requireServices())
      .then(({ db }) => {
        if (isCancelled) {
          return;
        }

        const userRef = doc(db, "users", user.uid);

        unsubscribeProfile = onSnapshot(
          userRef,
          (snapshot) => {
            setProfile((current) => ({
              ...current,
              subscription: snapshot.exists()
                ? snapshot.data().subscription || null
                : null,
            }));
          },
          (error) => {
            setFirebaseError(
              `Account details could not be loaded: ${error.message}`,
            );
          },
        );

        unsubscribeSaved = onSnapshot(
          collection(db, "users", user.uid, "savedBooks"),
          (snapshot) => {
            setProfile((current) => ({
              ...current,
              savedBooks: snapshot.docs
                .map((savedBook) => savedBook.data().book)
                .filter(Boolean),
            }));
          },
          (error) => {
            setFirebaseError(
              `Saved books could not be loaded: ${error.message}`,
            );
          },
        );

        unsubscribeFinished = onSnapshot(
          collection(db, "users", user.uid, "finishedBooks"),
          (snapshot) => {
            setProfile((current) => ({
              ...current,
              finishedBooks: snapshot.docs
                .map((finishedBook) => finishedBook.data().book)
                .filter(Boolean),
            }));
          },
          (error) => {
            setFirebaseError(
              `Finished books could not be loaded: ${error.message}`,
            );
          },
        );
      })
      .catch((error) => {
        if (!isCancelled) {
          setFirebaseError(error.message);
        }
      });

    return () => {
      isCancelled = true;
      if (unsubscribeProfile) {
        unsubscribeProfile();
      }
      if (unsubscribeSaved) {
        unsubscribeSaved();
      }
      if (unsubscribeFinished) {
        unsubscribeFinished();
      }
    };
  }, [user]);

  const openAuthModal = useCallback((returnTo = "/for-you") => {
    setAuthReturnTo(returnTo);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const register = useCallback(async (email, password) => {
    const { auth } = requireServices();
    return createUserWithEmailAndPassword(auth, email, password);
  }, []);

  const login = useCallback(async (email, password) => {
    const { auth } = requireServices();
    return signInWithEmailAndPassword(auth, email, password);
  }, []);

  const loginAsGuest = useCallback(async () => {
    const { auth } = requireServices();
    return signInAnonymously(auth);
  }, []);

  const loginWithGoogle = useCallback(async () => {
    const { auth } = requireServices();
    return signInWithPopup(auth, new GoogleAuthProvider());
  }, []);

  const resetPassword = useCallback(async (email) => {
    const { auth } = requireServices();
    return sendPasswordResetEmail(auth, email);
  }, []);

  const logout = useCallback(async () => {
    const { auth } = requireServices();
    return signOut(auth);
  }, []);

  const saveBook = useCallback(
    async (book) => {
      if (!user) {
        throw new Error("Sign in to save books to your library.");
      }

      if (!book?.id) {
        throw new Error("This book cannot be saved because it has no ID.");
      }

      const { db } = requireServices();
      const savedBookRef = doc(db, "users", user.uid, "savedBooks", book.id);
      const alreadySaved = profile.savedBooks.some(
        (savedBook) => savedBook.id === book.id,
      );

      if (alreadySaved) {
        await deleteDoc(savedBookRef);
      } else {
        await setDoc(savedBookRef, {
          book,
          savedAt: serverTimestamp(),
        });
      }
    },
    [profile.savedBooks, user],
  );

  const markBookFinished = useCallback(
    async (book) => {
      if (!user) {
        throw new Error("Sign in to save your reading progress.");
      }

      if (!book?.id) {
        throw new Error(
          "This book cannot be marked finished because it has no ID.",
        );
      }

      const { db } = requireServices();
      const finishedBookRef = doc(
        db,
        "users",
        user.uid,
        "finishedBooks",
        book.id,
      );

      await setDoc(finishedBookRef, {
        book,
        finishedAt: serverTimestamp(),
      });
    },
    [user],
  );

  const savedBookIds = useMemo(
    () => profile.savedBooks.map((book) => book.id),
    [profile.savedBooks],
  );
  const plan = profile.subscription?.plan || "basic";
  const isPremium =
    ["active", "trialing"].includes(profile.subscription?.status) &&
    ["premium", "premium-plus"].includes(plan);

  const value = useMemo(
    () => ({
      user,
      authLoading,
      firebaseError,
      authModalOpen,
      authReturnTo,
      openAuthModal,
      closeAuthModal,
      register,
      login,
      loginAsGuest,
      loginWithGoogle,
      resetPassword,
      logout,
      saveBook,
      markBookFinished,
      savedBooks: profile.savedBooks,
      finishedBooks: profile.finishedBooks,
      savedBookIds,
      subscription: profile.subscription,
      subscriptionPlan: isPremium ? plan : "basic",
      isPremium,
    }),
    [
      authLoading,
      authModalOpen,
      authReturnTo,
      closeAuthModal,
      firebaseError,
      isPremium,
      login,
      loginAsGuest,
      loginWithGoogle,
      logout,
      markBookFinished,
      openAuthModal,
      plan,
      profile.finishedBooks,
      profile.savedBooks,
      profile.subscription,
      register,
      resetPassword,
      saveBook,
      savedBookIds,
      user,
    ],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      <AuthModal />
    </AuthContext.Provider>
  );
}

function getFriendlyAuthError(error) {
  const messages = {
    "auth/email-already-in-use":
      "That email already has an account. Try logging in.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/invalid-credential": "The email or password is not correct.",
    "auth/user-not-found": "We could not find an account with that email.",
    "auth/wrong-password": "The password is not correct.",
    "auth/weak-password": "Choose a password with at least 6 characters.",
    "auth/popup-closed-by-user":
      "The Google sign-in window was closed before finishing.",
    "auth/operation-not-allowed":
      "This sign-in method is not enabled in the Firebase console yet.",
    "auth/network-request-failed":
      "Check your internet connection and try again.",
  };

  return (
    messages[error.code] || error.message || "Sign-in could not be completed."
  );
}

function AuthModal() {
  const {
    authModalOpen,
    authReturnTo,
    closeAuthModal,
    login,
    loginAsGuest,
    loginWithGoogle,
    register,
    resetPassword,
  } = useAuth();
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  if (!authModalOpen) {
    return null;
  }

  function handleClose() {
    setErrorMessage("");
    setSuccessMessage("");
    setEmail("");
    setPassword("");
    setMode("login");
    closeAuthModal();
  }

  async function finishSignIn(action) {
    setErrorMessage("");
    setSuccessMessage("");
    setIsSubmitting(true);

    try {
      await action();
      handleClose();
      router.push(authReturnTo);
    } catch (error) {
      setErrorMessage(getFriendlyAuthError(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (mode === "forgot") {
      setErrorMessage("");
      setSuccessMessage("");
      setIsSubmitting(true);

      try {
        await resetPassword(email);
        setSuccessMessage("Password reset email sent. Check your inbox.");
      } catch (error) {
        setErrorMessage(getFriendlyAuthError(error));
      } finally {
        setIsSubmitting(false);
      }

      return;
    }

    await finishSignIn(() =>
      mode === "register" ? register(email, password) : login(email, password),
    );
  }

  return (
    <div
      className="auth-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
    >
      <section
        className="auth-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
      >
        <button
          className="auth-modal__close"
          type="button"
          aria-label="Close sign-in dialog"
          onClick={handleClose}
        >
          &times;
        </button>
        <div className="auth-modal__illustration">
          <Image
            src="/images/login-illustration.png"
            alt=""
            width="280"
            height="260"
          />
          <p>Make the most of every minute.</p>
        </div>
        <div className="auth-modal__content">
          <h2 id="auth-modal-title">
            {mode === "register"
              ? "Create your account"
              : mode === "forgot"
                ? "Reset your password"
                : "Log in to Summarist"}
          </h2>
          {mode === "forgot" && (
            <p className="muted-copy">
              We will send you a link to reset your password.
            </p>
          )}
          {mode !== "forgot" && (
            <>
              <button
                type="button"
                className="guest-login"
                disabled={isSubmitting}
                onClick={() => finishSignIn(loginAsGuest)}
              >
                Login as a Guest
              </button>

              <div className="auth-divider">
                <span>or</span>
              </div>

              <button
                type="button"
                className="google-login"
                disabled={isSubmitting}
                onClick={() => finishSignIn(loginWithGoogle)}
              >
                <Image
                  src="/images/google-icon.png"
                  alt=""
                  width="24"
                  height="24"
                />
                Login with Google
              </button>

              <div className="auth-divider">
                <span>or</span>
              </div>
            </>
          )}
          <form onSubmit={handleSubmit} className="auth-form">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Email Address"
              required
            />
            {mode !== "forgot" && (
              <>
                <label htmlFor="auth-password">Password</label>
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={
                    mode === "register" ? "new-password" : "current-password"
                  }
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  minLength={6}
                  placeholder="Password"
                  required
                />
              </>
            )}

            {errorMessage && (
              <p className="form-message form-message--error" role="alert">
                {errorMessage}
              </p>
            )}
            {successMessage && (
              <p className="form-message form-message--success" role="status">
                {successMessage}
              </p>
            )}
            <button className="btn auth-form__submit" disabled={isSubmitting}>
              {isSubmitting
                ? "Please wait..."
                : mode === "register"
                  ? "Create account"
                  : mode === "forgot"
                    ? "Send reset link"
                    : "Log in"}
            </button>
          </form>
          {mode === "login" && (
            <button
              type="button"
              className="auth-text-button"
              onClick={() => {
                setMode("forgot");
                setErrorMessage("");
                setSuccessMessage("");
              }}
            >
              Forgot password?
            </button>
          )}
          <p className="auth-switch">
            {mode === "forgot" ? (
              <button
                type="button"
                className="auth-text-button"
                onClick={() => setMode("login")}
              >
                Back to log in
              </button>
            ) : (
              <>
                {mode === "register"
                  ? "Already have an account? "
                  : "New to Summarist? "}
                <button
                  type="button"
                  className="auth-text-button"
                  onClick={() => {
                    setMode(mode === "register" ? "login" : "register");
                    setErrorMessage("");
                    setSuccessMessage("");
                  }}
                >
                  {mode === "register" ? "Log in" : "Create an account"}
                </button>
              </>
            )}
          </p>
        </div>
      </section>
    </div>
  );
}
