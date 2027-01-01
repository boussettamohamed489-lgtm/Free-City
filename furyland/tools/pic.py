from PIL import Image
for k in 'solo squad duel world range'.split():
    i=Image.open(f'tools/mp_{k}.png').convert('RGB'); i.resize((416,752)).save(f'assets/m/{k}.webp',quality=82)
