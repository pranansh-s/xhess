'use client';

import Link from 'next/link';

import tw from 'tailwind-styled-components';

import { useAppSelector } from '@/redux/hooks';

const ProfileBubble = () => {
  const user = useAppSelector(state => state.user);
  if (!user) return null;

  const initial = user.displayName.charAt(0);
  return (
    <BubbleIcon href="/profile" aria-label={`Open profile for ${user.displayName}`}>
      {initial}
    </BubbleIcon>
  );
};

export default ProfileBubble;

const BubbleIcon = tw(Link)`
  group
  absolute
  right-5
  top-5
  z-50
  flex
  h-12
  w-12
  cursor-pointer
  items-center
  justify-center
  rounded-full
  bg-secondary
  font-serif
  text-xl
  font-extrabold
  uppercase
  transition-transform
  duration-75
  ease-out
  hover:scale-105
  active:scale-95
  focus-visible:outline-none
  focus-visible:ring-2
  focus-visible:ring-white/80
`;
