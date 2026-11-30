import { invoke } from "@tauri-apps/api/core";
import { useState } from "react";

import reactLogo from "./assets/react.svg";

const logos = [
  { alt: "Vite logo", href: "https://vite.dev", src: "/vite.svg" },
  { alt: "Tauri logo", href: "https://tauri.app", src: "/tauri.svg" },
  { alt: "React logo", href: "https://react.dev", src: reactLogo },
] as const;

const App = () => {
  const [greetMsg, setGreetMsg] = useState("");
  const [name, setName] = useState("");

  const greet = async () => {
    // Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
    setGreetMsg(await invoke("greet", { name }));
  };

  return (
    <main className="flex flex-col items-center gap-6 pt-24 text-center">
      <h1 className="text-3xl font-bold">Welcome to Tauri + React</h1>

      <div className="flex gap-8">
        {logos.map((logo) => (
          <a
            href={logo.href}
            key={logo.href}
            rel="noopener noreferrer"
            target="_blank"
          >
            <img
              alt={logo.alt}
              className="size-24 transition hover:scale-110"
              src={logo.src}
            />
          </a>
        ))}
      </div>
      <p>Click on the Tauri, Vite, and React logos to learn more.</p>

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void greet();
        }}
      >
        <input
          aria-label="Name"
          className="border-border bg-surface focus:border-primary rounded-lg border px-4 py-2 shadow-sm focus:outline-none"
          onChange={(e) => {
            setName(e.currentTarget.value);
          }}
          placeholder="Enter a name..."
        />
        <button
          className="bg-primary text-primary-foreground hover:bg-primary-hover cursor-pointer rounded-lg px-4 py-2 font-medium shadow-sm"
          type="submit"
        >
          Greet
        </button>
      </form>
      <p>{greetMsg}</p>
    </main>
  );
};

export default App;
