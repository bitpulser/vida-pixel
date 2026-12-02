# Vida

Un tema para Claude Code: el juego de la vida de Conway como fondo, en pixel art minimalista. Células pequeñas en blanco y grises sobre negro: nacen blancas y se apagan hacia gris oscuro si se quedan quietas. En la app de escritorio corre en vivo en la GPU, una generación cada 0.6 s; un clic sobre el fondo libre siembra vida y arrastrar dibuja células. En el teléfono, o con "reducir movimiento", se ve una imagen fija del mismo mundo.

El tema se dibuja en la app de escritorio y en la del teléfono; la terminal no dibuja temas.

## Instalar

En la app de escritorio: haz clic en **+** junto al cuadro de texto, luego **Plugins**, **Add marketplace** con `bitpulser/vida-pixel`, y después **Add plugin**.

En el prompt de una sesión de terminal:

```
/plugin install vida-pixel --marketplace bitpulser/vida-pixel
```

Responde `y` para agregar el marketplace y elige el alcance de usuario.

Desde una shell:

```bash
claude plugin install vida-pixel --marketplace bitpulser/vida-pixel
```

El repositorio es privado: solo se instala en una computadora que pueda leerlo en GitHub y que ya tenga una credencial de git para github.com (una llave SSH, o `gh auth login` y luego `gh auth setup-git`).
