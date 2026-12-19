import { useState } from "react";
import { Authenticator } from "@aws-amplify/ui-react";
import { HomeView } from "./components/HomeView";
import { GroupView } from "./components/GroupView";
import "./App.css";

function getInitialInvite(): string {
  const params = new URLSearchParams(window.location.search);
  return (params.get("invite") ?? "").trim().toUpperCase();
}

const authComponents = {
  Header() {
    return (
      <div className="auth-header">
        <img className="auth-logo" src="/logo.svg" alt="Secret Santa, Sorted logo" />
        <h1>Secret Santa, Sorted</h1>
        <p className="muted">Private draws · Minimal-shift dropout repair</p>
      </div>
    );
  },
};

export default function App() {
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [initialInvite] = useState<string>(getInitialInvite);

  return (
    <div className="auth-backdrop">
      <Authenticator components={authComponents}>
      {({ signOut, user }) => (
        <div className="app-shell">
          <header className="app-header">
            <div className="brand">
              <img className="brand-logo" src="/logo.svg" alt="Secret Santa, Sorted logo" />
              <div>
                <h1>Secret Santa, Sorted</h1>
                <p className="muted">Private draws · Minimal-shift dropout repair</p>
              </div>
            </div>
            <div className="user-bar">
              <span className="muted user-email" title={user?.signInDetails?.loginId ?? user?.username}>
                {user?.signInDetails?.loginId ?? user?.username}
              </span>
              <button className="btn btn-secondary btn-sm" onClick={signOut}>
                Sign out
              </button>
            </div>
          </header>

          <main className="app-main">
            {selectedGroupId && user?.userId ? (
              <GroupView
                groupId={selectedGroupId}
                userId={user.userId}
                onBack={() => setSelectedGroupId(null)}
              />
            ) : user?.userId ? (
              <HomeView
                userId={user.userId}
                initialInviteCode={initialInvite}
                onSelectGroup={setSelectedGroupId}
              />
            ) : null}
          </main>
        </div>
      )}
    </Authenticator>
    </div>
  );
}
