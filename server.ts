import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { fileURLToPath } from "url";
import { AppData, Poem, WishlistItem, LittleObservation } from "./src/types.js";

// Safe path resolution for ES Modules (development) and CommonJS (compiled production)
const __filename = (typeof import.meta !== "undefined" && import.meta.url) ? fileURLToPath(import.meta.url) : "";
const __dirname = __filename ? path.dirname(__filename) : process.cwd();

const DATA_FILE = path.join(__dirname, "data.json");
const UPLOADS_DIR = path.join(__dirname, "public", "uploads");

// Ensure uploads directory exists
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Default initial data representing their shared space
const INITIAL_DATA: AppData = {
  poems: [
    {
      id: "poem-1",
      title: "Luz de tarde",
      date: "12 de Julio, 2026",
      tag: "para vos",
      content: `Tenés esa manera de mirar\ncomo si el día no se quisiera ir,\ndejando un reflejo tibio,\nun rastro de sol antes de dormir.\n\nNo es el fuego que todo lo quema,\nsino un calor que se queda, despacio,\nun brillo que desarma las sombras\ny llena de calma el espacio.`,
      audioUrl: "",
      isVoiceRecorded: false
    },
    {
      id: "poem-2",
      title: "Compás en el aire",
      date: "15 de Julio, 2026",
      tag: "sobre vos",
      content: `Un giro, casi sin tocar el suelo,\ncomo si el viento te siguiera el juego,\ndibujás una línea en el aire,\nun ritmo callado, un destello nuevo.\n\nMe gusta verte encontrar la música\nen el silencio de cada rincón,\nllevar la alegría como bandera,\ncon la ligereza de una canción.`,
      audioUrl: "",
      isVoiceRecorded: false
    },
    {
      id: "poem-3",
      title: "Construir de a poco",
      date: "18 de Julio, 2026",
      tag: "todavía no dicho",
      content: `Apenas un saludo, un cruce de palabras,\nun mapa secreto que empieza a nacer.\nNo hay prisa por llegar a ninguna parte,\nel camino mismo es lo que quiero ver.\n\nUn espacio de a dos que se va llenando\nde risas cortas y de días quietos,\ndonde tus pasos alegres y los míos\nvan revelando todos los secretos.`,
      audioUrl: "",
      isVoiceRecorded: false
    }
  ],
  playlists: {
    mi: "https://open.spotify.com/embed/playlist/37i9dQZF1DX5c7f8mIby99?utm_source=generator",
    su: "https://open.spotify.com/embed/playlist/37i9dQZF1DX8U686vV0g70?utm_source=generator",
    nuestra: "https://open.spotify.com/embed/playlist/37i9dQZF1DXbTxe7JFgVmI?utm_source=generator"
  },
  wishlist: [
    {
      id: "wish-1",
      title: "Interestelar (Verla de noche con chocolates)",
      category: "PELÍCULAS",
      addedBy: "Él",
      status: "algún día",
      createdAt: "2026-07-18T10:00:00Z"
    },
    {
      id: "wish-2",
      title: "Stardew Valley (Crear una granja juntos)",
      category: "JUEGOS",
      addedBy: "Ella",
      status: "tenemos que hacerlo",
      createdAt: "2026-07-18T10:05:00Z"
    },
    {
      id: "wish-3",
      title: "It Takes Two (Pasarnos el juego cooperativo)",
      category: "JUEGOS",
      addedBy: "Él",
      status: "algún día",
      createdAt: "2026-07-18T10:10:00Z"
    },
    {
      id: "wish-4",
      title: "El Viaje de Chihiro (Noche de Ghibli)",
      category: "PELÍCULAS",
      addedBy: "Ella",
      status: "tenemos que hacerlo",
      createdAt: "2026-07-18T10:15:00Z"
    },
    {
      id: "wish-5",
      title: "Tomar un café en la cafetería llena de plantas que vimos",
      category: "OTRAS COSAS",
      addedBy: "Él",
      status: "en progreso",
      createdAt: "2026-07-18T10:20:00Z"
    }
  ],
  observations: [
    {
      id: "obs-1",
      content: "Me gusta lo alegre que sos. Tenés una risa que ilumina cualquier conversación.",
      date: "12 de Julio, 2026"
    },
    {
      id: "obs-2",
      content: "Me gusta escucharte hablar de danza árabe, se nota en tus ojos cómo lo disfrutás.",
      date: "14 de Julio, 2026"
    },
    {
      id: "obs-3",
      content: "Todavía hay muchas cosas sobre vos que no conozco, pero me encanta descubrirlas de a poco.",
      date: "16 de Julio, 2026"
    },
    {
      id: "obs-4",
      content: "Ese gesto espontáneo que hacés con las manos cuando te entusiasmás contando algo.",
      date: "18 de Julio, 2026"
    }
  ]
};

// Helper to read database
function readData(): AppData {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const content = fs.readFileSync(DATA_FILE, "utf-8");
      return JSON.parse(content);
    }
  } catch (error) {
    console.error("Error reading database:", error);
  }
  // Initialize with default
  writeData(INITIAL_DATA);
  return INITIAL_DATA;
}

// Helper to write database
function writeData(data: AppData) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (error) {
    console.error("Error writing database:", error);
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Support JSON request bodies up to 15MB for base64 audio recordings
  app.use(express.json({ limit: "15mb" }));

  // API Routes
  
  // Get all data
  app.get("/api/data", (req, res) => {
    const data = readData();
    res.json(data);
  });

  // Add new poem
  app.post("/api/poems", (req, res) => {
    const newPoem: Poem = req.body;
    if (!newPoem.title || !newPoem.content) {
       res.status(400).json({ error: "Title and content are required" });
       return;
    }
    const data = readData();
    const poemWithId = {
      ...newPoem,
      id: `poem-${Date.now()}`,
      date: newPoem.date || new Date().toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" })
    };
    data.poems.push(poemWithId);
    writeData(data);
    res.status(201).json(poemWithId);
  });

  // Update poem
  app.put("/api/poems/:id", (req, res) => {
    const { id } = req.params;
    const { title, content, audioUrl, isVoiceRecorded } = req.body;
    if (!title || !content) {
       res.status(400).json({ error: "Title and content are required" });
       return;
    }
    const data = readData();
    const poem = data.poems.find((p) => p.id === id);
    if (poem) {
      poem.title = title;
      poem.content = content;
      if (audioUrl !== undefined) poem.audioUrl = audioUrl;
      if (isVoiceRecorded !== undefined) poem.isVoiceRecorded = isVoiceRecorded;
      writeData(data);
      res.json(poem);
    } else {
      res.status(404).json({ error: "Poem not found" });
    }
  });

  // Delete poem
  app.delete("/api/poems/:id", (req, res) => {
    const { id } = req.params;
    const data = readData();
    data.poems = data.poems.filter((p) => p.id !== id);
    writeData(data);
    res.json({ success: true });
  });

  // Update Spotify playlists
  app.post("/api/playlists", (req, res) => {
    const { mi, su, nuestra } = req.body;
    const data = readData();
    if (mi !== undefined) data.playlists.mi = mi;
    if (su !== undefined) data.playlists.su = su;
    if (nuestra !== undefined) data.playlists.nuestra = nuestra;
    writeData(data);
    res.json(data.playlists);
  });

  // Add wishlist item
  app.post("/api/wishlist", (req, res) => {
    const { title, category, addedBy, status } = req.body;
    if (!title || !category || !addedBy) {
       res.status(400).json({ error: "Missing required fields" });
       return;
    }
    const data = readData();
    const newItem: WishlistItem = {
      id: `wish-${Date.now()}`,
      title,
      category,
      addedBy,
      status: status || "algún día",
      createdAt: new Date().toISOString()
    };
    data.wishlist.push(newItem);
    writeData(data);
    res.status(201).json(newItem);
  });

  // Update wishlist item status or other fields
  app.patch("/api/wishlist/:id", (req, res) => {
    const { id } = req.params;
    const { title, category, addedBy, status } = req.body;
    const data = readData();
    const item = data.wishlist.find((w) => w.id === id);
    if (item) {
      if (title !== undefined) item.title = title;
      if (category !== undefined) item.category = category;
      if (addedBy !== undefined) item.addedBy = addedBy;
      if (status !== undefined) item.status = status;
      writeData(data);
      res.json(item);
    } else {
      res.status(404).json({ error: "Item not found" });
    }
  });

  // Delete wishlist item
  app.delete("/api/wishlist/:id", (req, res) => {
    const { id } = req.params;
    const data = readData();
    data.wishlist = data.wishlist.filter((w) => w.id !== id);
    writeData(data);
    res.json({ success: true });
  });

  // Add observation (Pequeñas Cosas)
  app.post("/api/observations", (req, res) => {
    const { content } = req.body;
    if (!content) {
       res.status(400).json({ error: "Content is required" });
       return;
    }
    const data = readData();
    const newObs: LittleObservation = {
      id: `obs-${Date.now()}`,
      content,
      date: new Date().toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" })
    };
    data.observations.push(newObs);
    writeData(data);
    res.status(201).json(newObs);
  });

  // Update observation (Pequeñas Cosas)
  app.put("/api/observations/:id", (req, res) => {
    const { id } = req.params;
    const { content } = req.body;
    if (!content) {
       res.status(400).json({ error: "Content is required" });
       return;
    }
    const data = readData();
    const obs = data.observations.find((o) => o.id === id);
    if (obs) {
      obs.content = content;
      writeData(data);
      res.json(obs);
    } else {
      res.status(404).json({ error: "Observation not found" });
    }
  });

  // Delete observation
  app.delete("/api/observations/:id", (req, res) => {
    const { id } = req.params;
    const data = readData();
    data.observations = data.observations.filter((o) => o.id !== id);
    writeData(data);
    res.json({ success: true });
  });

  // Upload/Save voice recording
  app.post("/api/upload-audio", (req, res) => {
    const { audioData, poemId } = req.body; // audioData is base64 string
    if (!audioData) {
       res.status(400).json({ error: "No audio data provided" });
       return;
    }

    try {
      // Decode base64 audio and write to disk
      const matches = audioData.match(/^data:(audio\/[a-zA-Z0-9.-]+);base64,(.+)$/);
      let base64Buffer;
      let extension = "webm"; // default extension

      if (matches && matches.length === 3) {
        const mimeType = matches[1];
        base64Buffer = Buffer.from(matches[2], "base64");
        if (mimeType.includes("mp3")) extension = "mp3";
        else if (mimeType.includes("wav")) extension = "wav";
        else if (mimeType.includes("ogg")) extension = "ogg";
        else if (mimeType.includes("m4a")) extension = "m4a";
      } else {
        // Fallback for raw base64 data
        base64Buffer = Buffer.from(audioData, "base64");
      }

      const filename = `recording-${poemId || Date.now()}-${Date.now()}.${extension}`;
      const filepath = path.join(UPLOADS_DIR, filename);

      fs.writeFileSync(filepath, base64Buffer);

      const url = `/uploads/${filename}`;

      // If a poem ID was specified, automatically update that poem's audioUrl
      if (poemId) {
        const data = readData();
        const poem = data.poems.find((p) => p.id === poemId);
        if (poem) {
          poem.audioUrl = url;
          poem.isVoiceRecorded = true;
          writeData(data);
        }
      }

      res.json({ success: true, url });
    } catch (error) {
      console.error("Failed to save audio file:", error);
      res.status(500).json({ error: "Failed to save audio file" });
    }
  });

  // Serve uploaded files statically
  app.use("/uploads", express.static(UPLOADS_DIR));

  // Vite development or production routing
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // Expose uploads inside dist as well if built, but generally we can serve from root public/uploads
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
