//! Ajuste la fenêtre principale à l'écran au lancement.
//!
//! `tauri.conf.json` fixe une taille de 1440 × 900 et un minimum de 1366 × 768
//! en points logiques. Sur un écran mis à l'échelle (Windows à 150 % sur un
//! 1920 × 1200, soit 1280 × 800 points), ce minimum dépasse la zone utile :
//! le bas de la fenêtre passe sous la barre des tâches. On ramène alors le
//! minimum et la taille à la zone utile de l'écran, barre de titre comprise.

use tauri::{LogicalSize, Manager, Runtime, WebviewWindow};

pub fn fit_to_screen<R: Runtime>(window: &WebviewWindow<R>) -> tauri::Result<()> {
    let Some(monitor) = window.current_monitor()? else {
        return Ok(());
    };
    let scale = monitor.scale_factor();
    let work_area = monitor.work_area().size.to_logical::<f64>(scale);
    let outer = window.outer_size()?.to_logical::<f64>(scale);
    let inner = window.inner_size()?.to_logical::<f64>(scale);

    // Place disponible pour le contenu, une fois retirés le cadre et la barre de titre.
    let available_width = work_area.width - (outer.width - inner.width);
    let available_height = work_area.height - (outer.height - inner.height);

    let config = window
        .config()
        .app
        .windows
        .iter()
        .find(|w| w.label == window.label());
    let min_width = config.and_then(|w| w.min_width).unwrap_or(0.0);
    let min_height = config.and_then(|w| w.min_height).unwrap_or(0.0);

    if available_width < min_width || available_height < min_height {
        window.set_min_size(Some(LogicalSize::new(
            min_width.min(available_width),
            min_height.min(available_height),
        )))?;
        // Écran plus petit que le minimum prévu : autant lui donner tout l'écran.
        return window.maximize();
    }

    if inner.width > available_width || inner.height > available_height {
        window.set_size(LogicalSize::new(
            inner.width.min(available_width),
            inner.height.min(available_height),
        ))?;
        window.center()?;
    }
    Ok(())
}
