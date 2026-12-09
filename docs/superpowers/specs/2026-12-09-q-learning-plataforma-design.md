# Plataforma de evaluación de Q-learning — Diseño

Fecha: 2026-12-09 · Materia: Aprendizaje Automático II

## 1. Intención

Una web estática para **evaluar en vivo** a los alumnos sobre Q-learning durante el examen. El docente mira la pantalla mientras el alumno opera. No hay registro ni envío de resultados: la evaluación es la observación del docente. La web enseña y verifica dos cosas:

1. **Entrenamiento:** que el alumno sepa ejecutar a mano un paso completo de Q-learning con política ε-greedy (elegir ε según el número de experiencia, decidir explorar o explotar, elegir la acción, observar s′ y r, y aplicar la ecuación de actualización).
2. **Explotación:** que sepa usar una tabla Q ya entrenada eligiendo siempre la acción de mayor Q, sin guiarse por el laberinto.

La ecuación de referencia es:

```
Q(s,a) ← Q(s,a) + α · [ r + γ · max_a′ Q(s′,a′) − Q(s,a) ]
```

## 2. Objetivos, no-objetivos y anti-objetivos

**Objetivos**
- Cada decisión del alumno se valida en el momento, con un cartel de acierto (tilde verde) o de error (cruz roja). Cada tipo de error tiene su cartel de acierto correspondiente.
- La interfaz no regala respuestas: no insinúa cuál ε elegir, ni qué acción tomar al explotar, ni qué valor va en cada lugar de la ecuación.
- Funciona en GitHub Pages, liviana y pública.

**No-objetivos**
- Guardar, exportar o enviar resultados del alumno. No hay contador de aciertos ni de errores.
- Cuentas, login o servidor.
- Uso principal en celulares (el foco es escritorio o notebook; el touch debe funcionar, pero no se optimiza el layout para pantallas chicas).

**Anti-objetivos** (aunque "funcione", sería un fracaso)
- Que algún texto, tooltip o ayuda delate que ε depende del número de experiencia.
- Que en Explotación se resalte o sugiera la acción correcta.
- Que la tabla Q desborde el viewport y obligue a scrollear para ver filas durante el ejercicio.

## 3. Restricciones

- **Pantalla mínima: 1366×768** (zoom del navegador al 100 %). En esa resolución **todo entra sin scroll**: la tabla completa y la columna derecha entera (tupla del MDP, panel del robot y ecuación). Para lograrlo, la **tupla del MDP es colapsable**: colapsada muestra una sola línea "MDP = ⟨S, A, P, R, γ⟩" y se expande al hacer click. En pantallas más grandes puede arrancar expandida. El modal de ε (curva, zoom, campo, Confirmar y dados) también tiene que entrar en 1366×768. Decisión del docente.
- Hosting: GitHub Pages (solo archivos estáticos).
- Idioma de la interfaz: español rioplatense ("arrastrá", "elegí").
- Todo el estado vive en la pestaña. Recargar o pulsar "Reiniciar" vuelve al estado inicial.

## 4. Enfoques considerados

| Enfoque | A favor | En contra |
|---|---|---|
| **A. Vite + React + TypeScript + Motion + dnd-kit, deploy con GitHub Actions** (elegido) | Animaciones ricas (dados, robot, brillo de celdas, carteles), arrastre robusto con mouse y touch, tipado para la lógica de Q-learning, tests unitarios, deploy automático en cada push. | Requiere un paso de build (resuelto por Actions). |
| B. HTML/CSS/JS puro, sin build | Cero tooling. | El arrastre de muchos elementos con validación y las animaciones coordinadas se vuelven frágiles y difíciles de mantener. |
| C. Framework con SSR (Next.js, etc.) | — | No aporta nada en Pages y agrega complejidad. |

El docente pidió "la mayor complejidad que permita GitHub Pages". El enfoque A es lo más completo que corre 100 % en el navegador. Esta elección de stack fue decisión del diseñador.

## 5. El entorno (MDP)

### 5.1 Laberinto *(propuesta del diseñador; el builder puede ajustar la forma respetando las reglas de abajo)*

Grilla de 5×5. `#` = pared, `I` = inicio (centro), `E` = salida.

```
     c0  c1  c2  c3  c4
r0   .   .   .   #   E
r1   .   #   .   .   .
r2   .   #   I   #   .
r3   .   .   .   #   .
r4   #   .   .   .   .
```

- Estados = cada casilla libre: **19 estados**, incluida la salida. Se nombran **S1…S19** en orden de lectura (fila por fila, de izquierda a derecha).
- Reglas que debe cumplir cualquier ajuste: inicio en el centro exacto; entre 15 y 22 estados, para que la tabla entre en el viewport; la salida en un borde.

### 5.2 Tupla del MDP (se muestra arriba del panel derecho en Entrenamiento)

- **S:** {S1, …, S19}, cada casilla libre del laberinto.
- **A:** {↑ arriba, ↓ abajo, ← izquierda, → derecha}.
- **P:** determinista. P(s′|s,a) = 1 para la casilla destino, o para la misma casilla si el movimiento choca con una pared o con el borde.
- **R:** −1 por paso; −5 si choca (y se queda en la misma casilla); +10 al llegar a la salida.
- **γ:** 0,9.

Hiperparámetro mostrado junto al robot: **α = 0,1**.

### 5.3 Estado terminal

La salida conserva su nombre en orden de lectura (con el laberinto propuesto es **S4**) y lleva un ícono de bandera en la tabla y en el laberinto *(decisión del diseñador)*. Aparece como fila de la tabla con sus 4 valores Q en **0,00**, y siempre queda en 0. Si s′ es la salida, max Q(s′,a′) = 0: el alumno arrastra un 0 desde esa fila. Después de actualizar, el robot vuelve al inicio (centro).

## 6. Pantalla "Entrenamiento"

### 6.1 Layout

```
┌──────────────────────────┬────────────────────────────────────────┐
│  TABLA Q                 │  Tupla MDP: S, A, P, R, γ              │
│       ↑     ↓    ←    →  ├────────────────────────────────────────┤
│  S1  0.12 -0.40 ...      │  PANEL DEL ROBOT                       │
│  S2  ...                 │  [mini laberinto con S1..S19]  α=0,1   │
│  ...  (fila s resaltada) │  Estado actual: S9  [Acción: →]        │
│  ...  (fila s′ resaltada)│  Experiencia n.º 693   γ=0,9           │
│  S19 ...  (S4 🏁 = 0,00) │  [Elegir acción] / [Realizar experiencia]│
│                          │  Estado siguiente: S10   Recompensa: -1│
│  (altura máx. = viewport)├────────────────────────────────────────┤
│                          │  ECUACIÓN DE ACTUALIZACIÓN (con huecos) │
│                          │  "Arrastrá los valores para calcular"  │
└──────────────────────────┴────────────────────────────────────────┘
                                                     [Reiniciar]
```

- **Izquierda:** tabla Q a toda la altura disponible, **sin superar el viewport** (las filas se ajustan a la altura; nunca se scrollea).
- **Derecha, de arriba abajo:** tupla MDP → panel del robot → ecuación. El robot va arriba de la ecuación, porque sus variables son la fuente de lo que se arrastra.
- El laberinto aparece solo como **miniatura** en el panel del robot, con los nombres S1…S19 en las casillas. Durante "Realizar experiencia" la miniatura se agranda (overlay) para mostrar el movimiento y después vuelve a su tamaño.
- Botón **Reiniciar** (discreto, por ejemplo en la cabecera) que devuelve todo al estado inicial, para pasar al siguiente alumno.

### 6.2 Colores de rol (consistentes en toda la pantalla)

| Rol | Dónde se usa |
|---|---|
| Estado actual s | fila en la tabla, casilla en la miniatura, etiqueta "Estado actual" |
| Acción a | indicador de acción junto al robot y resaltado de columna |
| Estado siguiente s′ | fila en la tabla, etiqueta "Estado siguiente" |
| Recompensa r | etiqueta "Recompensa" |
| α y γ | fichas arrastrables en el panel del robot |

Los cuatro primeros colores son distintos entre sí. La paleta concreta queda a cargo del builder.

### 6.3 Valores iniciales

- **Tabla Q:** valores aleatorios con 2 decimales en [−2,00 ; 1,00], que representan un entrenamiento temprano. Se regeneran al Reiniciar. La fila de la salida siempre es 0. **No debe haber empates en el máximo de una fila** (si los hay, se vuelve a sortear esa fila).
- **ε:** decaimiento exponencial ε(n) = 0,999ⁿ.
- **Número de experiencia inicial:** 693, donde ε ≈ 0,50 (50 % de explorar y 50 % de explotar). Aumenta en 1 con cada actualización completada.
- **Estado inicial:** el centro (I).

### 6.4 Flujo de un paso

**Paso 1: Elegir acción.** Botón "Elegir acción" en el panel del robot. Abre un modal.

**Paso 2: Elegir ε (modal).**
- Título: "Elegir épsilon". Muestra **solo** la curva de decaimiento, con ejes rotulados "Experiencias" (x) y "ε" (y), y una grilla fina.
- El alumno hace **click sobre la curva** y aparece un marcador que muestra **únicamente el valor de ε**, nunca el de x. También puede **escribir ε a mano** en un campo numérico.
- **Zoom** con la rueda del mouse y con botones +/−. Las marcas de los ejes se recalculan al ampliar. El rango x por defecto es 0–5000.
- No hay ningún texto que relacione ε con la experiencia. El número de experiencia solo aparece en el panel del robot.
- Botón **Confirmar**. Se acepta si |ε elegido − ε(n actual)| ≤ 0,01.
  - Error: cruz roja, "El épsilon debe corresponder al número de experiencia actual." (Este texto lo pidió el docente para el error; solo aparece después de fallar.)
  - Acierto: tilde verde.

**Paso 3: Dados.** Después del acierto, en el mismo modal: animación de dados que termina mostrando un número aleatorio uniforme en [0, 1) con 2 decimales. Se compara contra ε:
- número < ε → **Explorar**
- número ≥ ε → **Explotar**

Aparece un **cartel amarillo**: por ejemplo, "0,73 ≥ ε = 0,50 → Se explota". El modal se cierra.

**Paso 4: Elegir la acción en la tabla.**
- Se habilitan las **cabeceras de columna** y las **celdas de la columna** como objetivo de click.
- Al pasar el mouse, toda la columna se resalta con el color de rol de la acción.
- **Explorar:** cualquier acción es válida (acierto).
- **Explotar:** solo es válida la de mayor Q en la fila de s. Si elige otra: error que explica "Al explotar se elige la acción de mayor Q en la fila de S_i". Puede reintentar. Al acertar: tilde verde.
- Una vez elegida, aparece la **flecha** de la acción junto al robot (en el color de la acción) y en la tabla queda resaltada esa columna.

**Paso 5: Realizar experiencia.** Con estado y acción definidos, aparece el botón "Realizar experiencia" junto al robot.
- Animación: la miniatura se agranda y el robot se mueve (o choca contra la pared y rebota) en el laberinto.
- Después, junto al robot aparecen **Estado siguiente: S_j** y **Recompensa: r**, cada uno en su color.
- La **fila de s′** se pinta con su color en la tabla. Si s′ = s (choque), la fila muestra los dos roles (por ejemplo, borde de un color y relleno del otro).
- La **celda (s, a)** pasa a llamar la atención (brillo pulsante o escala que late) hasta que se actualiza.

**Paso 6: Ecuación.**
- La ecuación también llama la atención (pulso o borde animado) y muestra el cartel **"Arrastrá los valores para calcular"**.
- Huecos de la ecuación: **Q(s,a)** (un solo hueco que, al llenarse, completa las dos apariciones), **α**, **r**, **γ**, **max Q(s′,a′)**.
- **Todo es arrastrable**, para que el alumno se pueda equivocar: cada celda de la tabla, cada nombre de fila (S_i), cada nombre de columna (acciones), y las fichas α, γ, r, estado actual, estado siguiente, acción y número de experiencia.
- **Validación por origen, no por valor** (si dos celdas tienen el mismo número, solo cuenta la correcta):
  - Q(s,a) ← la celda (fila s, columna a).
  - α ← la ficha α.
  - γ ← la ficha γ.
  - r ← la ficha Recompensa.
  - max Q(s′,a′) ← la celda de mayor valor en la fila s′. Con empate, vale cualquiera de los máximos (en la fila de la salida todas valen).
- Soltar en el lugar equivocado (otro origen, un nombre de fila o columna, etc.) muestra un error que **no dice la respuesta**: "Ese valor no va ahí". Soltar fuera de un hueco no hace nada (el elemento vuelve a su lugar).
- Cada acierto muestra un tilde verde breve y deja el valor fijo en el hueco.

**Paso 7: Calcular y escribir.**
- Con los 5 huecos completos, la ecuación se calcula sola con los valores mostrados (2 decimales) y el resultado se redondea a 2 decimales.
- Aparece una ficha **"Q nuevo = x,xx"** con el cartel "Arrastralo a la celda que corresponde".
- Si la suelta en la celda (s, a): acierto, la celda se actualiza con una animación. Si la suelta en otra celda: error (sin decir cuál es la correcta).

**Paso 8: Avanzar.**
- El número de experiencia aumenta en 1 y el robot se mueve en la miniatura al estado siguiente, que pasa a ser el estado actual.
- Si s′ era la salida: cartel "¡Llegó a la salida!" y el robot vuelve al inicio (centro).
- Se limpian la acción, s′, r, los huecos de la ecuación y los resaltados. Vuelve a habilitarse "Elegir acción".

## 7. Pantalla "Explotación"

- **Tabla Q entrenada** con valores reales: los Q* de convergencia del mismo laberinto, con las mismas recompensas y γ = 0,9, calculados por iteración de valor o por Q-learning hasta converger. Se pueden calcular al cargar la página o precalcularse en el build.
- **Laberinto grande**, con el robot en una **casilla libre aleatoria** que no sea la salida.
- La fila del estado actual se resalta en la tabla. Al pasar el mouse por una columna, se resalta toda la columna.
- **Click en cualquier parte de una columna** (cabecera o celda) → el robot pasa al estado siguiente según esa acción, con animación.
- Si la acción elegida **no** es la de mayor Q de la fila: **efecto rojo** (destello o sacudida en la celda o fila), pero **el robot se mueve igual**. No hay pistas de cuál era la correcta. Con empate de máximos, cualquiera de ellos es correcto.
- Al llegar a la salida: festejo breve y el robot reaparece en otra casilla aleatoria.

## 8. Lo que queda a cargo del builder

- Paleta, tipografía y estilo visual (sobrio y legible en proyector o notebook).
- Diseño exacto de la animación de los dados, del robot y de los carteles. Los carteles se cierran solos o con click; que no tapen la tabla ni la ecuación más de lo necesario.
- Forma exacta del laberinto, respetando las reglas de 5.1.
- Estructura del código y tests. Mínimo: tests unitarios de la lógica (transiciones, recompensas, ε, actualización Q, cálculo de Q*, validaciones de arrastre).
- Workflow de GitHub Actions para el deploy en Pages.
