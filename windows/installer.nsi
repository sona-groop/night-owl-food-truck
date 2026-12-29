; SPDX-License-Identifier: AGPL-3.0-or-later
; Copyright (C) 2026 Carol and Josh (jhdrummer3).
Unicode true
!include "MUI2.nsh"
Name "Night Owl Food Truck"
OutFile "${OUT}"
InstallDir "$LOCALAPPDATA\Programs\Night Owl Food Truck"
RequestExecutionLevel user
SetCompressor /SOLID lzma
!define UKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\NightOwlFoodTruck"
!define MUI_ICON "${SRC}/resources/app/icon.ico"
!insertmacro MUI_PAGE_LICENSE "${SRC}/LICENSE-NIGHT-OWL-FOOD-TRUCK.txt"
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\NightOwlFoodTruck.exe"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
; While Pip works, the game is still running beside the clock, and its files cannot be replaced. Its
; own program is asked to close, and then stopped. The game is saved after every step.
!macro CloseGame
  nsExec::Exec 'taskkill /IM NightOwlFoodTruck.exe'
  Pop $0
  Sleep 1500
  nsExec::Exec 'taskkill /F /IM NightOwlFoodTruck.exe'
  Pop $0
  Sleep 500
!macroend
Section
  !insertmacro CloseGame
  SetOutPath "$INSTDIR"
  File /r "${SRC}/*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$SMPROGRAMS\Night Owl Food Truck.lnk" "$INSTDIR\NightOwlFoodTruck.exe" "" "$INSTDIR\resources\app\icon.ico"
  CreateShortcut "$DESKTOP\Night Owl Food Truck.lnk" "$INSTDIR\NightOwlFoodTruck.exe" "" "$INSTDIR\resources\app\icon.ico"
  WriteRegStr HKCU "Software\Classes\AppUserModelId\org.sona.NightOwlFoodTruck" "DisplayName" "Night Owl Food Truck"
  WriteRegStr HKCU "${UKEY}" "DisplayName" "Night Owl Food Truck"
  WriteRegStr HKCU "${UKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UKEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
SectionEnd
Section "Uninstall"
  !insertmacro CloseGame
  DeleteRegKey HKCU "Software\Classes\AppUserModelId\org.sona.NightOwlFoodTruck"
  Delete "$SMPROGRAMS\Night Owl Food Truck.lnk"
  Delete "$DESKTOP\Night Owl Food Truck.lnk"
  RMDir /r "$LOCALAPPDATA\Programs\Night Owl Food Truck"
  DeleteRegKey HKCU "${UKEY}"
SectionEnd
