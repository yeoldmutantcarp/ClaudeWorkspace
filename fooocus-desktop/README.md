# Fooocus Desktop

An unofficial Electron desktop wrapper for an existing Fooocus Windows installation. It starts the existing embedded Python environment with AMD DirectML and opens the local Fooocus interface inside an Electron window.

## Important

This is a desktop wrapper, **not a self-contained Fooocus AI installation**. Keep your existing Fooocus folder, Python runtime, installed DirectML packages, and downloaded AI models on the PC. The app does not download or bundle those large files.

Default folder:
`%USERPROFILE%\Downloads\Fooocus_win64_2-5-0\Fooocus_win64_2-5-0`

Use Browse in the app if your folder is elsewhere. It must contain both `python_embeded` and `Fooocus` subfolders.

## Build

The GitHub Actions workflow builds a Windows x64 NSIS installer and portable executable. The generated logo is used for the Windows executable, installer, uninstaller, shortcuts, taskbar/window icon, and Fooocus page favicon.

The resulting build is unsigned, so Windows may display a security reputation warning. Keep Smart App Control enabled; do not disable Windows security to run an unsigned app.

## Run command

```powershell
.\python_embeded\python.exe -s Fooocus\entry_with_update.py --directml
```

The wrapper runs this command from the selected Fooocus directory and checks for the local service at `http://127.0.0.1:7865/`.

Fooocus is a separate open-source project. This wrapper is unofficial and is not affiliated with or endorsed by its authors.
