"use client";
import { useActionState } from "react";
import type { Profile, Test } from "@/lib/types";
import { updateProfile, type ProfileState } from "./actions";

export default function ProfileForm({ profile, tests }: { profile: Profile; tests: Test[] }) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(updateProfile, null);
  return (
    <form className="form" action={action}>
      <label htmlFor="full_name">Your name</label>
      <input id="full_name" name="full_name" defaultValue={profile.full_name} autoComplete="name" maxLength={100} />
      <label htmlFor="city">City</label>
      <input id="city" name="city" defaultValue={profile.city} autoComplete="address-level2" maxLength={60} />
      <fieldset>
        <legend>Tests I am preparing for</legend>
        <div className="check-grid">
          {tests.map((t) => (
            <label key={t.id} className="check"><input type="checkbox" name="target_tests" value={t.id} defaultChecked={profile.target_tests.includes(t.id)} /> {t.name}</label>
          ))}
        </div>
      </fieldset>
      {state && <p className={`alert ${state.ok ? "ok" : "bad"}`} role="status">{state.message}</p>}
      <button className="btn" type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
    </form>
  );
}
