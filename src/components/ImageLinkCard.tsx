import { Link } from 'react-router-dom';

interface Props {
  to: string;
  title: string;
  description: string;
  image: string; // shown faded behind the text
}

// A link card: faded background image, a title and a short description.
const ImageLinkCard = ({ to, title, description, image }: Props) => {
  return (
    <Link
      to={to}
      className='group relative flex min-h-[200px] flex-col justify-end gap-2 overflow-hidden rounded-[14px] border border-[#DDE0E5] bg-white p-5 text-[#13284A] transition-shadow hover:shadow-lg'
    >
      <img
        src={image}
        alt=''
        loading='lazy'
        className='absolute inset-0 h-full w-full object-cover opacity-30 transition-all duration-300 group-hover:scale-105 group-hover:opacity-40'
      />
      <h2 className='relative text-[28px] font-black'>{title}</h2>
      <p className='relative text-[17px] font-semibold leading-snug text-[#2B3A55]'>{description}</p>
    </Link>
  );
};

export default ImageLinkCard;
