# Smart Plant Health Inspection — Complete Local Package

This package includes the current Next.js frontend, Python FastAPI backend, OpenCV color analyzer, the cleaned basil image dataset (297 unique by SHA-256), and training/evaluation scripts.

**Important: the original trained `basil_health_model.keras` was NOT in any uploaded archive. This package cannot include the already-trained weights or guarantee the earlier 80% test accuracy.** If you still have the model on your computer, copy it into `backend/models/basil_health_model.keras` for identical predictions. Otherwise, use `TRAIN-MODEL.ps1` to train a NEW model with the included data. Training requires internet access once for the ImageNet pretrained weights. New training results may differ.

## Windows quick start

1. Extract the ZIP and open `Smart-Plant-Complete-Package` in VS Code.
2. If available, copy your ORIGINAL `basil_health_model.keras` into `backend/models/`.
3. If the model is missing, run the following from the project root in PowerShell:
   ```powershell
   .\TRAIN-MODEL.ps1
   ```
   If PowerShell script policy blocks it, run `Set-ExecutionPolicy -Scope Process Bypass` first, or run the commands in the script manually.
4. Start two VS Code terminals from the project root:
   ```powershell
   .\START-BACKEND.ps1
   ```
   ```powershell
   .\START-FRONTEND.ps1
   ```
5. Open http://localhost:8000/api/health and check `model.loaded` is `true`.
6. Open http://localhost:3000/analyze; upload a basil image.

Prerequisites: Python 3.12 and Node.js 20.9+; first setup needs internet to install dependencies. Two terminals must stay running. Frontend default API target is http://localhost:8000.

## Structure
- `frontend/`: professional Next.js site, analyzer, graphics, result displays
- `backend/`: FastAPI, classification module, color analysis module
- `dataset/cleaned/`: 297 unique-by-byte basil images, train/validation/test folders
- `scripts/`: retraining and evaluation scripts matching the earlier MobileNetV2 architecture
- `results/`: generated plots and reports after training
- `START-*.ps1`, `TRAIN-MODEL.ps1`: Windows helpers

The original project dataset was contaminated by duplicate files; curated data in this package was deduplicated by exact hash only. Near-duplicates may still exist. The frontend preview includes illustrative results and should not be mistaken for real classification results. The original training model is not included.

For further documentation see `README.md` and `RUN-WINDOWS.md`.
