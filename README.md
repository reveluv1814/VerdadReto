# Verdad o Reto

Juego de Verdad o Reto con ruleta para jugar en grupo desde **un solo celular**.
Página estática (HTML, CSS, JS + un JSON). Sin base de datos: los jugadores se guardan en el navegador.

## Cómo se juega
1. Agrega jugadores con **nombre y género** (mínimo 2).
2. Toca **Girar**: la ruleta elige a quién le toca.
3. El jugador elige **Verdad** o **Reto**.
   Regla: no se puede elegir verdad más veces seguidas que `maxVerdadesSeguidas` (por defecto 1). Después de una verdad, toca reto.

## Preguntas: `prompts.json`
```json
{
  "maxVerdadesSeguidas": 1,
  "generos": { "hombre": "Hombre", "mujer": "Mujer" },
  "preguntas": {
    "todos":  { "verdad": ["..."], "reto": ["..."] },
    "hombre": { "verdad": ["..."], "reto": ["..."] },
    "mujer":  { "verdad": ["..."], "reto": ["..."] }
  }
}
```
- A cada jugador le salen las preguntas de `todos` más las de su género.
- `generos` define las opciones del formulario; puedes añadir más (cada clave nueva necesita su bloque en `preguntas`, o se usará solo `todos`).
- Marcadores dentro del texto:
  - `{jugador}` → otro jugador al azar.
  - `{hombre}`, `{mujer}` (o cualquier clave de `generos`) → otro jugador de ese género. Si no hay ninguno, esa pregunta no sale.

## Probar en local
Como la página lee `prompts.json`, ábrela con un servidor local (no con doble clic):
```bash
python3 -m http.server 8000
```
y entra a http://localhost:8000

## Publicar en GitHub Pages
```bash
git init
git add .
git commit -m "Verdad o Reto"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/verdad-o-reto.git
git push -u origin main
```
En GitHub: **Settings → Pages → Deploy from a branch → `main` / `(root)`**.
