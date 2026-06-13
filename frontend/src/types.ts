export interface ButtonConfig {
  text: string;
  soundfile: string;
  image: string | null;
  text_color: string;
  button_color: string;
  sound_url: string;
  image_url: string | null;
}

export interface ConfigResponse {
  title: string;
  buttons_horizontal: number;
  buttons: ButtonConfig[];
}
